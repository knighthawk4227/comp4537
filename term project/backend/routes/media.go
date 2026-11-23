package routes

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)
func (h *Handler) UploadImage(c *gin.Context) {
	// authentication check
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized, please log in."})
		return
	}
	userID := userIDVal.(uint) // Type assertion to uint, uses as number. 

	// fetch file from form data
	file, err := c.FormFile("image")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Failed to upload image"})
		return
	}

	// create unique filename using timestamp and original filename
	timestamp := time.Now().UnixNano()
	ext := filepath.Ext(file.Filename)
	storageKey := fmt.Sprintf("%d_%d%s", timestamp, userID, ext)

	saveDir := "./uploads/images"
	if err := os.MkdirAll(saveDir, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create upload directory"})
		return
	}

	savePath := filepath.Join(saveDir, storageKey)
	if err := c.SaveUploadedFile(file, savePath); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save image"})
		return
	}

	// add to database media_assets table 
	media := models.MediaAsset{
		UploaderID:       userID,
		Type:             models.MediaImage,
		OriginalFilename: file.Filename,
		StorageKey:       storageKey,
		MimeType:         file.Header.Get("Content-Type"),
		SizeBytes:        file.Size,
		AltText:          c.PostForm("alt_text"),
	}

	if err := h.DB.Create(&media).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database record failed"})
		return
	}

	baseURL := os.Getenv("BASE_URL")
	if baseURL == "" {
		scheme := "http"
		if c.Request.TLS != nil {
			scheme = "https"
		}
		baseURL = fmt.Sprintf("%s://%s", scheme, c.Request.Host)
	}

	c.JSON(http.StatusOK, gin.H{"message": "Image uploaded successfully", "mediaID": media.ID, "url": fmt.Sprintf("%s/uploads/images/%s", baseURL, storageKey)})
}

func StartImageCleanupJob(db *gorm.DB) {
	// set the timer every 24 hours
	ticker := time.NewTicker(24 * time.Hour)

	go func() {
		for range ticker.C {
			var models []models.MediaAsset

			// finds old uploads that are not attached to article body media or referenced as cover images
			cutoff := time.Now().Add(-24 * time.Hour)
			db.
				Where("article_id IS NULL AND created_at < ?", cutoff).
				Where(
					`id NOT IN (SELECT cover_image_id FROM articles WHERE cover_image_id IS NOT NULL)
					AND id NOT IN (SELECT cover_image_id FROM events WHERE cover_image_id IS NOT NULL)
					AND id NOT IN (SELECT cover_image_id FROM archived_pdfs WHERE cover_image_id IS NOT NULL)`,
				).
				Find(&models)

			for _, asset := range models {
				// delete the file from the folder
				savePath := filepath.Join("./uploads/images", asset.StorageKey)
				os.Remove(savePath)

				// delete the record from the PostgreSQL database
				db.Delete(&asset)
			}
		}
	}()
}

func (h *Handler) GetMediaAsset(c *gin.Context) {
	notImplemented(c)
}
