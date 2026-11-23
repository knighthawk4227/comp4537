package routes

import (
	"net/http"
	"backend/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)


func (h *Handler) GetLiveStream(c *gin.Context) {
	var ls models.LiveStream

	result := h.DB.First(&ls)
	// if result has an error just stop livestream 
	if result.Error == gorm.ErrRecordNotFound {
		ls = models.LiveStream{
			Title:	"",
			Description: "",
			StreamURL: "",
			IsLive: false,
		}
		h.DB.Create(&ls)
	} else if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not start stream"})
		return
	}

	c.JSON(http.StatusOK, ls)
}

func (h *Handler) UpdateLiveStream(c *gin.Context) {
	var req models.UpdateLiveStreamRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var ls models.LiveStream

	result := h.DB.First(&ls) 
	if result.Error == gorm.ErrRecordNotFound {
		ls = models.LiveStream{}
		h.DB.Create(&ls)
	} else if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "coult not get live stream"})
		return
	}

	ls.Title 		= req.Title
	ls.Description 	= req.Description
	ls.IsLive 		= req.IsLive
	ls.StreamURL 	= req.StreamURL

	if err := h.DB.Save(&ls).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "issue updating live stream"})
		return
	}

	c.JSON(http.StatusOK, ls)
}