package routes

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func (h *Handler) ListEvents(c *gin.Context) {
	var events []models.Event

	query := h.DB.Model(&models.Event{}).Preload("CoverImage").Where("is_published = ?", true)
	scope := strings.ToLower(strings.TrimSpace(c.DefaultQuery("scope", "all")))
	now := time.Now()

	switch scope {
	case "", "all":
		query = query.Order("starts_at ASC")
	case "upcoming":
		query = query.Where("starts_at >= ?", now).Order("starts_at ASC")
	case "past":
		query = query.Where("starts_at < ?", now).Order("starts_at DESC")
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid scope"})
		return
	}

	if rawLimit := strings.TrimSpace(c.Query("limit")); rawLimit != "" {
		limit, err := strconv.Atoi(rawLimit)
		if err != nil || limit <= 0 {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid limit"})
			return
		}
		if limit > 100 {
			limit = 100
		}
		query = query.Limit(limit)
	}

	if err := query.Find(&events).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not get events"})
		return
	}

	c.JSON(http.StatusOK, events)
}

func (h *Handler) GetEvent(c *gin.Context) {
	event, err := h.findPublishedEventByIdentifier(c.Param("identifier"))
	if err == gorm.ErrRecordNotFound {
		c.JSON(http.StatusNotFound, gin.H{"error": "event not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not find event"})
		return
	}

	c.JSON(http.StatusOK, event)
}

func (h *Handler) findPublishedEventByIdentifier(identifier string) (models.Event, error) {
	var event models.Event

	query := h.DB.Preload("CoverImage").Where("is_published = ?", true)

	if id, err := strconv.ParseUint(identifier, 10, 64); err == nil {
		err = query.Where("id = ?", uint(id)).First(&event).Error
		return event, err
	}

	err := query.Where("slug = ?", identifier).First(&event).Error
	return event, err
}
