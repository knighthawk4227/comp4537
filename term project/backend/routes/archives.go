package routes

import (
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

const (
	archiveIssuesDir          = "./.archive/issues"
	archiveImagesDir          = "./.archive/imgs"
	maxArchiveUploadSizeBytes = 100 << 20
)

var (
	archiveCodePattern = regexp.MustCompile(`^CG[0-9]{3}(?:_CG[0-9]{3})*(?:-[A-Z])?$`)
	archiveDatePattern = regexp.MustCompile(`^[0-9A-Za-z][0-9A-Za-z_-]*$`)
)

type Issue struct {
	Num      string `json:"num"`
	Date     string `json:"date"`
	Image    string `json:"image"`
	PDF      string `json:"pdf"`
	Filename string `json:"filename"`
}

func (h *Handler) GetArchivedPDF(c *gin.Context) {
	h.issuesMu.RLock()
	defer h.issuesMu.RUnlock()
	c.JSON(http.StatusOK, h.issuesCache)
}

func (h *Handler) UploadArchivedPDF(c *gin.Context) {
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxArchiveUploadSizeBytes)

	code, err := normalizeArchiveCode(c.PostForm("name"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	date, err := normalizeArchiveDate(c.PostForm("date"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	file, err := c.FormFile("pdf")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "pdf file is required"})
		return
	}

	if strings.ToLower(filepath.Ext(file.Filename)) != ".pdf" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "only PDF files are allowed"})
		return
	}

	if ok, err := uploadedFileLooksLikePDF(file); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "could not read uploaded PDF"})
		return
	} else if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "uploaded file is not a valid PDF"})
		return
	}

	coverImage, err := c.FormFile("cover_image")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cover image is required"})
		return
	}

	coverImageExt := strings.ToLower(filepath.Ext(coverImage.Filename))

	if err := os.MkdirAll(archiveIssuesDir, 0o755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create archive directory"})
		return
	}
	if err := os.MkdirAll(archiveImagesDir, 0o755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create archive image directory"})
		return
	}

	filename := fmt.Sprintf("%s %s.pdf", code, date)
	savePath := filepath.Join(archiveIssuesDir, filename)
	if _, err := os.Stat(savePath); err == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "archive PDF already exists"})
		return
	} else if !os.IsNotExist(err) {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not check archive PDF"})
		return
	}

	coverImageFilename := code + coverImageExt
	coverImagePath := filepath.Join(archiveImagesDir, coverImageFilename)
	coverImageTempPath := filepath.Join(archiveImagesDir, "."+coverImageFilename+".upload")

	if err := c.SaveUploadedFile(coverImage, coverImageTempPath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save cover image"})
		return
	}

	if err := c.SaveUploadedFile(file, savePath); err != nil {
		_ = os.Remove(coverImageTempPath)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save archive PDF"})
		return
	}

	if err := os.Rename(coverImageTempPath, coverImagePath); err != nil {
		_ = os.Remove(savePath)
		_ = os.Remove(coverImageTempPath)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not save cover image"})
		return
	}
	removeOtherImagesForCode(archiveImagesDir, code, coverImageFilename)

	if err := h.LoadIssues(); err != nil {
		_ = os.Remove(savePath)
		_ = os.Remove(coverImagePath)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not refresh archive list"})
		return
	}

	if issue, ok := h.findCachedIssue(filename); ok {
		c.JSON(http.StatusCreated, gin.H{"success": true, "issue": issue})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"success": true})
}

func (h *Handler) DeleteArchivedPDF(c *gin.Context) {
	filename := strings.TrimSpace(c.Param("filename"))
	if filename == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "archive filename is required"})
		return
	}

	if filepath.Base(filename) != filename || strings.ToLower(filepath.Ext(filename)) != ".pdf" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid archive filename"})
		return
	}

	deletePath := filepath.Join(archiveIssuesDir, filename)
	if err := os.Remove(deletePath); err != nil {
		if os.IsNotExist(err) {
			c.JSON(http.StatusNotFound, gin.H{"error": "archive PDF not found"})
			return
		}

		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not delete archive PDF"})
		return
	}

	if err := h.LoadIssues(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "archive PDF deleted but archive list could not refresh"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

func BuildIssues(issuesDir, imgsDir string) ([]Issue, error) {
	entries, err := os.ReadDir(issuesDir)
	if err != nil {
		return nil, err
	}

	var issues []Issue

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		filename := entry.Name()

		if strings.ToLower(filepath.Ext(filename)) != ".pdf" {
			continue
		}

		// Remove ".pdf"
		base := strings.TrimSuffix(filename, filepath.Ext(filename))

		// Split into, code (CG001) and date (1982_83-Winter)
		parts := strings.SplitN(base, " ", 2)
		if len(parts) != 2 {
			continue
		}

		code := parts[0]
		date := parts[1]

		imgFile := findImageForCode(imgsDir, code)

		issues = append(issues,
			Issue{
				Num:      issueNumFromCode(code),
				Date:     formatDate(date),
				Image:    "/static/images/" + url.PathEscape(imgFile),
				PDF:      "/static/issues/" + url.PathEscape(filename),
				Filename: filename,
			})
	}

	// Sort them in reverse order for displaying it on the archive page
	sort.Slice(issues, func(i, j int) bool {
		return issueSortKey(issues[i].Num) > issueSortKey(issues[j].Num)
	})

	return issues, nil
}

func (h *Handler) findCachedIssue(filename string) (Issue, bool) {
	h.issuesMu.RLock()
	defer h.issuesMu.RUnlock()

	for _, issue := range h.issuesCache {
		if issue.Filename == filename {
			return issue, true
		}
	}

	return Issue{}, false
}

func normalizeArchiveCode(value string) (string, error) {
	code := strings.ToUpper(strings.TrimSpace(value))
	if code == "" {
		return "", fmt.Errorf("archive name is required")
	}

	if ext := filepath.Ext(code); strings.EqualFold(ext, ".pdf") {
		code = strings.TrimSuffix(code, ext)
	}
	code = strings.TrimPrefix(code, "COMMON GROUND")
	code = strings.TrimSpace(code)

	if n, err := strconv.Atoi(code); err == nil {
		code = fmt.Sprintf("CG%03d", n)
	}

	if !strings.HasPrefix(code, "CG") {
		code = "CG" + code
	}

	if !archiveCodePattern.MatchString(code) {
		return "", fmt.Errorf("archive name must be an issue code like CG343")
	}

	return code, nil
}

func normalizeArchiveDate(value string) (string, error) {
	date := strings.TrimSpace(value)
	if date == "" {
		return "", fmt.Errorf("archive date is required")
	}

	date = strings.ReplaceAll(date, " ", "_")
	date = strings.ReplaceAll(date, "/", "_")

	if !archiveDatePattern.MatchString(date) {
		return "", fmt.Errorf("archive date can only contain letters, numbers, dashes, and underscores")
	}

	return date, nil
}

func uploadedFileLooksLikePDF(fileHeader *multipart.FileHeader) (bool, error) {
	file, err := fileHeader.Open()
	if err != nil {
		return false, err
	}
	defer file.Close()

	header := make([]byte, 5)
	n, err := io.ReadFull(file, header)
	if err != nil && err != io.ErrUnexpectedEOF {
		return false, err
	}

	return n == len(header) && string(header) == "%PDF-", nil
}

func findImageForCode(imgsDir, code string) string {
	entries, err := os.ReadDir(imgsDir)
	if err != nil {
		return code + ".jpg"
	}
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		name := e.Name()
		ext := strings.ToLower(filepath.Ext(name))
		if strings.TrimSuffix(name, ext) == code {
			return name
		}
	}
	return code + ".jpg"
}

func removeOtherImagesForCode(imgsDir, code, keepName string) {
	entries, err := os.ReadDir(imgsDir)
	if err != nil {
		return
	}

	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		name := e.Name()
		if name == keepName {
			continue
		}
		ext := strings.ToLower(filepath.Ext(name))
		if strings.TrimSuffix(name, ext) == code {
			_ = os.Remove(filepath.Join(imgsDir, name))
		}
	}
}

func issueNumFromCode(code string) string {
	// Combined issue: CG316_CG317 -> 316-317
	if strings.Contains(code, "_CG") {
		parts := strings.Split(code, "_CG")
		if len(parts) == 2 {
			left := strings.TrimPrefix(parts[0], "CG")
			right := parts[1]

			left = trimLeadingZeros(left)
			right = trimLeadingZeros(right)

			return left + "-" + right
		}
	}

	// East/West issue: CG290-E -> 290-E
	if strings.Contains(code, "-") {
		num := trimLeadingZeros(strings.TrimPrefix(code, "CG"))
		return num
	}

	// Standard issue: CG001 -> 1
	num := trimLeadingZeros(strings.TrimPrefix(code, "CG"))
	return num
}

func trimLeadingZeros(s string) string {
	s = strings.TrimLeft(s, "0")
	if s == "" {
		return "0"
	}
	return s
}

func formatDate(date string) string {
	parts := strings.SplitN(date, "-", 2)
	if len(parts) != 2 {
		return strings.ReplaceAll(date, "_", "/")
	}

	yearPart := strings.ReplaceAll(parts[0], "_", "/")
	monthPart := strings.ReplaceAll(parts[1], "_", "/")

	return yearPart + " " + monthPart
}

func issueSortKey(num string) float64 {
	// Combined issue: "316-317" -> sort as 316
	if strings.Count(num, "-") == 1 {
		parts := strings.SplitN(num, "-", 2)

		// If second part is numeric, it's a combined issue.
		if _, err := strconv.Atoi(parts[1]); err == nil {
			if n, err := strconv.Atoi(parts[0]); err == nil {
				return float64(n)
			}
		}
	}

	// East/West issue: "290-E", "290-W"
	if strings.HasSuffix(num, "-E") || strings.HasSuffix(num, "-W") {
		parts := strings.SplitN(num, "-", 2)
		if len(parts) == 2 {
			n, err := strconv.Atoi(parts[0])
			if err == nil {
				switch parts[1] {
				case "E":
					return float64(n) + 0.1
				case "W":
					return float64(n) + 0.2
				}
			}
		}
	}

	n, err := strconv.Atoi(num)
	if err != nil {
		return 0
	}

	return float64(n)
}
