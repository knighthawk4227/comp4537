package routes

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"backend/models"
	"backend/utils"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

const (
	eventCleanupInterval = 24 * time.Hour
	eventRetentionPeriod = 30 * 24 * time.Hour
)

func (h *Handler) ListAdminEvents(c *gin.Context) {
	var events []models.Event

	query := h.DB.Model(&models.Event{})
	scope := strings.ToLower(strings.TrimSpace(c.DefaultQuery("scope", "all")))
	now := time.Now()

	switch scope {
	case "", "all":
		query = query.Order("starts_at ASC")
	case "upcoming":
		query = query.Where("COALESCE(ends_at, starts_at) >= ?", now).Order("starts_at ASC")
	case "past":
		query = query.Where("COALESCE(ends_at, starts_at) < ?", now).Order("starts_at DESC")
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid scope"})
		return
	}

	query = query.Preload("CoverImage")

	if err := query.Find(&events).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not get events"})
		return
	}

	c.JSON(http.StatusOK, events)
}

func (h *Handler) CreateAdminEvent(c *gin.Context) {
	event, err := h.bindEventRequest(c, 0, nil)
	if err != nil {
		return
	}

	if err := h.DB.Create(&event).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not create event"})
		return
	}

	c.JSON(http.StatusCreated, event)
}

func (h *Handler) UpdateAdminEvent(c *gin.Context) {
	existing, err := h.findAdminEventByIdentifier(c.Param("identifier"))
	if err == gorm.ErrRecordNotFound {
		c.JSON(http.StatusNotFound, gin.H{"error": "event not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load event"})
		return
	}

	event, bindErr := h.bindEventRequest(c, existing.ID, &existing)
	if bindErr != nil {
		return
	}

	if err := h.DB.Save(&event).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not update event"})
		return
	}

	c.JSON(http.StatusOK, event)
}

func (h *Handler) DeleteAdminEvent(c *gin.Context) {
	event, err := h.findAdminEventByIdentifier(c.Param("identifier"))
	if err == gorm.ErrRecordNotFound {
		c.JSON(http.StatusNotFound, gin.H{"error": "event not found"})
		return
	}
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not load event"})
		return
	}

	if err := h.DB.Delete(&event).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not delete event"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}

func (h *Handler) bindEventRequest(
	c *gin.Context,
	excludeID uint,
	existing *models.Event,
) (models.Event, error) {
	var req models.UpsertEventRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid event payload"})
		return models.Event{}, err
	}

	title := strings.TrimSpace(req.Title)
	if title == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "title is required"})
		return models.Event{}, gorm.ErrInvalidData
	}

	startsAt, err := parseEventTime(req.StartsAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "startsAt must be a valid RFC3339 timestamp"})
		return models.Event{}, err
	}

	endsAt, err := parseOptionalEventTime(req.EndsAt)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "endsAt must be a valid RFC3339 timestamp"})
		return models.Event{}, err
	}
	if endsAt != nil && endsAt.Before(startsAt) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "endsAt must be after startsAt"})
		return models.Event{}, gorm.ErrInvalidData
	}

	slug, err := uniqueEventSlug(h.DB, title, excludeID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Could not generate event slug"})
		return models.Event{}, err
	}

	event := models.Event{}
	if existing != nil {
		event = *existing
	}

	event.Title = title
	event.Slug = slug
	event.Summary = strings.TrimSpace(req.Summary)
	event.Description = strings.TrimSpace(req.Description)
	event.Category = fallbackString(req.Category, "Community")
	event.Host = fallbackString(req.Host, "Common Ground")
	event.Location = fallbackString(req.Location, "Location to be announced")
	event.StartsAt = startsAt
	event.EndsAt = endsAt
	event.Timezone = fallbackString(req.Timezone, "America/Vancouver")
	event.CoverImageID = req.CoverImageID
	event.CoverImageURL = strings.TrimSpace(req.CoverImageURL)
	event.IsPublished = req.IsPublished

	return event, nil
}

func (h *Handler) findAdminEventByIdentifier(identifier string) (models.Event, error) {
	var event models.Event

	if id, err := strconv.ParseUint(identifier, 10, 64); err == nil {
		err = h.DB.Where("id = ?", uint(id)).First(&event).Error
		return event, err
	}

	err := h.DB.Where("slug = ?", identifier).First(&event).Error
	return event, err
}

func StartExpiredEventCleanupJob(db *gorm.DB) {
	go cleanupExpiredEvents(db)

	ticker := time.NewTicker(eventCleanupInterval)

	go func() {
		for range ticker.C {
			cleanupExpiredEvents(db)
		}
	}()
}

func cleanupExpiredEvents(db *gorm.DB) {
	cutoff := time.Now().Add(-eventRetentionPeriod)

	result := db.Where("COALESCE(ends_at, starts_at) < ?", cutoff).Delete(&models.Event{})
	if result.Error != nil {
		utils.LogWarn("[Events] Failed to clean expired events: %v", result.Error)
		return
	}

	if result.RowsAffected > 0 {
		utils.LogInfo("[Events] Cleaned up %d expired event(s)", result.RowsAffected)
	}
}

func parseEventTime(value string) (time.Time, error) {
	return time.Parse(time.RFC3339, strings.TrimSpace(value))
}

func parseOptionalEventTime(value string) (*time.Time, error) {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" {
		return nil, nil
	}

	parsed, err := time.Parse(time.RFC3339, trimmed)
	if err != nil {
		return nil, err
	}

	return &parsed, nil
}

func fallbackString(value, fallback string) string {
	trimmed := strings.TrimSpace(value)
	if trimmed == "" {
		return fallback
	}
	return trimmed
}
