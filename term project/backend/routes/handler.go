package routes

import (
	"net/http"
	"sync"

	"backend/config"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// Handler holds shared dependencies for route handlers.
// DB can be nil for now while the project is still being wired up.
type Handler struct {
	DB          *gorm.DB
	Cfg         *config.Config
	issuesMu    sync.RWMutex
	issuesCache []Issue
}

func NewHandler(db *gorm.DB, cfg *config.Config) *Handler {
	return &Handler{
		DB:  db,
		Cfg: cfg,
	}
}

func notImplemented(c *gin.Context) {
	c.JSON(http.StatusNotImplemented, gin.H{
		"error": "not implemented yet",
	})
}

func (h *Handler) Status(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status": "online",
	})
}

func (h *Handler) LoadIssues() error {
	issues, err := BuildIssues(archiveIssuesDir, archiveImagesDir)
	if err != nil {
		return err
	}

	h.issuesMu.Lock()
	defer h.issuesMu.Unlock()
	h.issuesCache = issues
	return nil
}
