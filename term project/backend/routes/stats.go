package routes

import (
	"net/http"
	"time"

	"backend/models"

	"github.com/gin-gonic/gin"
)

func (h *Handler) GetAdminStats(c *gin.Context) {
	now := time.Now()

	var publishedArticles int64
	if err := h.DB.Model(&models.Article{}).
		Where("published_at IS NOT NULL AND published_at <= ?", now).
		Count(&publishedArticles).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not count published articles"})
		return
	}

	var userAccounts int64
	if err := h.DB.Model(&models.User{}).Count(&userAccounts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not count user accounts"})
		return
	}

	var upcomingEvents int64
	if err := h.DB.Model(&models.Event{}).
		Where("is_published = ? AND starts_at >= ?", true, now).
		Count(&upcomingEvents).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not count upcoming events"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"publishedArticles": publishedArticles,
		"userAccounts":      userAccounts,
		"upcomingEvents":    upcomingEvents,
	})
}
