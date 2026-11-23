package routes

import (
	"bytes"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"backend/models"
	"backend/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func (h *Handler) PublishArticle(c *gin.Context) {
	title := strings.TrimSpace(c.PostForm("title"))
	author := strings.TrimSpace(c.PostForm("author"))
	description := strings.TrimSpace(c.PostForm("description"))
	category := strings.TrimSpace(c.PostForm("category"))

	if title == "" || author == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "title and author are required"})
		return
	}

	file, err := c.FormFile("article_file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "article file is required"})
		return
	}

	ext := strings.ToLower(filepath.Ext(file.Filename))
	if ext != ".docx" && ext != ".rtf" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "only .docx and .rtf files are allowed"})
		return
	}

	var coverImageID *uint
	if raw := strings.TrimSpace(c.PostForm("cover_image_id")); raw != "" && raw != "0" {
		id, err := strconv.ParseUint(raw, 10, 64)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cover_image_id"})
			return
		}
		parsed := uint(id)
		coverImageID = &parsed
	}

	slug := uuid.NewString()
	now := time.Now()

	article := models.Article{
		Author:       author,
		Title:        title,
		Slug:         slug,
		Description:  description,
		Category:     category,
		ContentHTML:  "<p>Processing...</p>",
		CoverImageID: coverImageID,
		PublishedAt:  &now,
	}

	if err := h.DB.Create(&article).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create article"})
		return
	}

	tmpDir := "./uploads/articles/tmp"
	if err := os.MkdirAll(tmpDir, 0o755); err != nil {
		h.DB.Delete(&article)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create temp directory"})
		return
	}

	tmpPath := filepath.Join(tmpDir, fmt.Sprintf("article-%d%s", article.ID, ext))

	if err := c.SaveUploadedFile(file, tmpPath); err != nil {
		h.DB.Delete(&article)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save uploaded file"})
		return
	}
	defer os.Remove(tmpPath)

	mediaOutputDir := fmt.Sprintf("./uploads/articles/%d", article.ID)
	publicMediaURL := fmt.Sprintf("/uploads/articles/%d", article.ID)

	html, err := ConvertDocumentToHTML(tmpPath, article.ID, mediaOutputDir, publicMediaURL)
	if err != nil {
		h.DB.Delete(&article)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	article.ContentHTML = html

	if err := h.DB.Save(&article).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save article content"})
		return
	}

	c.JSON(http.StatusCreated, article)
}

func (h *Handler) ListPublishedArticles(c *gin.Context) {
	var articles []models.Article

	query := h.DB.
		Preload("CoverImage").
		Where("published_at IS NOT NULL AND published_at <= ?", time.Now())

	if category := strings.TrimSpace(c.Query("category")); category != "" {
		query = query.Where("category = ?", category)
	}

	result := query.Order("published_at DESC").Find(&articles)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not get articles"})
		return
	}

	c.JSON(http.StatusOK, articles)
}

func (h *Handler) ListAdminArticles(c *gin.Context) {
	var articles []models.Article

	query := h.DB.Preload("CoverImage")

	switch strings.TrimSpace(c.Query("status")) {
	case "", "all":
	case "published":
		query = query.Where("published_at IS NOT NULL AND published_at <= ?", time.Now())
	case "unpublished":
		query = query.Where("published_at IS NULL OR published_at > ?", time.Now())
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid article status"})
		return
	}

	result := query.Order("created_at DESC").Find(&articles)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not get articles"})
		return
	}

	c.JSON(http.StatusOK, articles)
}

func (h *Handler) DeleteAdminArticle(c *gin.Context) {
	slug := strings.TrimSpace(c.Param("slug"))
	if slug == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "article slug is required"})
		return
	}

	var article models.Article
	if err := h.DB.Where("slug = ?", slug).First(&article).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	var mediaAssets []models.MediaAsset
	if err := h.DB.Where("article_id = ?", article.ID).Find(&mediaAssets).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article media"})
		return
	}

	if err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("article_id = ?", article.ID).Delete(&models.ArticleReaction{}).Error; err != nil {
			return err
		}

		if err := tx.Where("article_id = ?", article.ID).Delete(&models.Comment{}).Error; err != nil {
			return err
		}

		if err := tx.Where("article_id = ?", article.ID).Delete(&models.MediaAsset{}).Error; err != nil {
			return err
		}

		return tx.Delete(&article).Error
	}); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not delete article"})
		return
	}

	articleMediaDir := filepath.Join("./uploads/articles", strconv.FormatUint(uint64(article.ID), 10))
	if err := os.RemoveAll(articleMediaDir); err != nil {
		utils.LogWarn("[Articles] Failed to remove media directory %q: %v", articleMediaDir, err)
	}

	for _, asset := range mediaAssets {
		imagePath := filepath.Join("./uploads/images", asset.StorageKey)
		if err := os.Remove(imagePath); err != nil && !os.IsNotExist(err) {
			utils.LogWarn("[Articles] Failed to remove media asset %q: %v", imagePath, err)
		}
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

func (h *Handler) UpdateAdminArticle(c *gin.Context) {
	slug := strings.TrimSpace(c.Param("slug"))
	if slug == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "article slug is required"})
		return
	}

	var article models.Article
	if err := h.DB.Where("slug = ?", slug).First(&article).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	title := strings.TrimSpace(c.PostForm("title"))
	author := strings.TrimSpace(c.PostForm("author"))
	description := strings.TrimSpace(c.PostForm("description"))
	category := strings.TrimSpace(c.PostForm("category"))

	if title == "" || author == "" || description == "" || category == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "title, author, description, and category are required"})
		return
	}

	rawCoverImageID := strings.TrimSpace(c.PostForm("cover_image_id"))
	if rawCoverImageID == "" || rawCoverImageID == "0" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cover image is required"})
		return
	}

	coverImageID, err := strconv.ParseUint(rawCoverImageID, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid cover_image_id"})
		return
	}
	parsedCoverImageID := uint(coverImageID)

	file, err := c.FormFile("article_file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "article file is required"})
		return
	}

	ext := strings.ToLower(filepath.Ext(file.Filename))
	if ext != ".docx" && ext != ".rtf" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "only .docx and .rtf files are allowed"})
		return
	}

	tmpDir := "./uploads/articles/tmp"
	if err := os.MkdirAll(tmpDir, 0o755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create temp directory"})
		return
	}

	tmpPath := filepath.Join(tmpDir, fmt.Sprintf("article-%d-update%s", article.ID, ext))
	if err := c.SaveUploadedFile(file, tmpPath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save uploaded file"})
		return
	}
	defer os.Remove(tmpPath)

	finalMediaDir := fmt.Sprintf("./uploads/articles/%d", article.ID)
	nextMediaDir := filepath.Join(tmpDir, fmt.Sprintf("article-%d-media-update-%d", article.ID, time.Now().UnixNano()))
	publicMediaURL := fmt.Sprintf("/uploads/articles/%d", article.ID)

	html, err := ConvertDocumentToHTML(tmpPath, article.ID, nextMediaDir, publicMediaURL)
	if err != nil {
		_ = os.RemoveAll(nextMediaDir)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if err := os.RemoveAll(finalMediaDir); err != nil {
		_ = os.RemoveAll(nextMediaDir)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not replace article media"})
		return
	}

	if err := os.MkdirAll(filepath.Dir(finalMediaDir), 0o755); err != nil {
		_ = os.RemoveAll(nextMediaDir)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not prepare article media directory"})
		return
	}

	if err := os.Rename(nextMediaDir, finalMediaDir); err != nil {
		_ = os.RemoveAll(nextMediaDir)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not replace article media"})
		return
	}

	now := time.Now()
	article.Author = author
	article.Title = title
	article.Description = description
	article.Category = category
	article.ContentHTML = html
	article.CoverImageID = &parsedCoverImageID
	article.PublishedAt = &now

	if err := h.DB.Save(&article).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save article changes"})
		return
	}

	if err := h.DB.Preload("CoverImage").First(&article, article.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not load updated article"})
		return
	}

	c.JSON(http.StatusOK, article)
}

func (h *Handler) GetPublishedArticle(c *gin.Context) {
	slug := c.Param("slug")
	var article models.Article

	result := h.DB.
		Preload("CoverImage").
		Where("slug = ?", slug).
		Where("published_at IS NOT NULL AND published_at <= ?", time.Now()).
		First(&article)

	if result.Error == gorm.ErrRecordNotFound {
		c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
		return
	}
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not find article"})
		return
	}

	c.JSON(http.StatusOK, article)
}

func (h *Handler) ListArticleComments(c *gin.Context) {
	slug := c.Param("slug")
	var article models.Article

	if err := h.DB.
		Select("id").
		Where("slug = ?", slug).
		Where("published_at IS NOT NULL AND published_at <= ?", time.Now()).
		First(&article).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "article not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load article"})
		return
	}

	var comments []models.Comment

	if err := h.DB.
		Where("article_id = ? AND status = ? AND parent_id IS NULL", article.ID, models.CommentVisible).
		Preload("Author").
		Order("created_at ASC").
		Find(&comments).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load comments"})
		return
	}

	for i := range comments {
		if err := h.loadCommentReplies(&comments[i]); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load comments"})
			return
		}
	}

	c.JSON(http.StatusOK, comments)
}

func (h *Handler) loadCommentReplies(comment *models.Comment) error {
	var replies []models.Comment

	if err := h.DB.
		Where("parent_id = ? AND status = ?", comment.ID, models.CommentVisible).
		Preload("Author").
		Order("created_at ASC").
		Find(&replies).Error; err != nil {
		return err
	}

	for i := range replies {
		if err := h.loadCommentReplies(&replies[i]); err != nil {
			return err
		}
	}

	comment.Replies = replies
	return nil
}

func ConvertDocumentToHTML(inputPath string, articleID uint, mediaOutputDir, publicMediaURL string) (string, error) {
	ext := strings.ToLower(filepath.Ext(inputPath))

	var format string
	switch ext {
	case ".docx":
		format = "docx"
	case ".rtf":
		format = "rtf"
	default:
		return "", fmt.Errorf("unsupported file type: %s", ext)
	}

	tempDir, err := os.MkdirTemp("", "article-media-*")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(tempDir)

	cmd := exec.Command(
		"pandoc",
		inputPath,
		"-f", format,
		"-t", "html",
		"--extract-media="+tempDir,
	)

	var stdout bytes.Buffer
	var stderr bytes.Buffer

	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	if err := cmd.Run(); err != nil {
		return "", fmt.Errorf("pandoc failed: %w: %s", err, stderr.String())
	}

	html := stdout.String()

	if err := os.MkdirAll(mediaOutputDir, 0o755); err != nil {
		return "", err
	}

	replacements := map[string]string{}
	imageCount := 1

	err = filepath.WalkDir(tempDir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return err
		}

		if d.IsDir() {
			return nil
		}

		imageExt := strings.ToLower(filepath.Ext(path))
		switch imageExt {
		case ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg":
		default:
			return nil
		}

		newName := fmt.Sprintf("article-%d-image-%d%s", articleID, imageCount, imageExt)
		imageCount++

		finalPath := filepath.Join(mediaOutputDir, newName)

		if err := copyFile(path, finalPath); err != nil {
			return err
		}

		relPath, err := filepath.Rel(tempDir, path)
		if err != nil {
			return err
		}

		relPath = filepath.ToSlash(relPath)
		publicURL := strings.TrimRight(publicMediaURL, "/") + "/" + newName

		replacements[relPath] = publicURL
		replacements[filepath.Base(relPath)] = publicURL

		return nil
	})
	if err != nil {
		return "", err
	}

	return rewriteImageSrcs(html, replacements), nil
}

func rewriteImageSrcs(html string, replacements map[string]string) string {
	srcRegex := regexp.MustCompile(`(?i)src=["']([^"']+)["']`)

	return srcRegex.ReplaceAllStringFunc(html, func(match string) string {
		parts := srcRegex.FindStringSubmatch(match)
		if len(parts) != 2 {
			return match
		}

		oldSrc := parts[1]

		if newSrc, ok := replacements[oldSrc]; ok {
			return strings.Replace(match, oldSrc, newSrc, 1)
		}

		if newSrc, ok := replacements[filepath.Base(oldSrc)]; ok {
			return strings.Replace(match, oldSrc, newSrc, 1)
		}

		return match
	})
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()

	if _, err := io.Copy(out, in); err != nil {
		return err
	}

	return out.Sync()
}
