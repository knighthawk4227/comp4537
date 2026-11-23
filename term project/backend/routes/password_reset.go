package routes

import (
	"backend/models"
	"backend/utils"
	"crypto/rand"
	"encoding/hex"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

func (h *Handler) ForgotPassword(c *gin.Context) {
	var req models.ForgotPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))

	// Always return the same response to avoid leaking whether an email is registered.
	ok := gin.H{"message": "If that email is registered, you will receive a reset link shortly."}

	var user models.User
	if err := h.DB.Where("email = ?", email).First(&user).Error; err != nil {
		c.JSON(http.StatusOK, ok)
		return
	}

	// Invalidate any existing unused tokens for this user.
	h.DB.Where("user_id = ? AND used = false", user.ID).Delete(&models.PasswordResetToken{})

	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		utils.LogError("[Auth] Failed to generate reset token: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not generate reset token"})
		return
	}
	tokenStr := hex.EncodeToString(tokenBytes)

	resetToken := models.PasswordResetToken{
		UserID:    user.ID,
		Token:     tokenStr,
		ExpiresAt: time.Now().Add(1 * time.Hour),
		Used:      false,
	}
	if err := h.DB.Create(&resetToken).Error; err != nil {
		utils.LogError("[Auth] Failed to store reset token: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not create reset token"})
		return
	}

	frontendURL := h.Cfg.FrontendURL[0]
	resetLink := fmt.Sprintf("%s/reset-password?token=%s", frontendURL, tokenStr)
	body := fmt.Sprintf(`
<p>Hi %s,</p>
<p>You requested a password reset for your Common Ground account.</p>
<p><a href="%s">Click here to reset your password</a></p>
<p>This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
`, user.Username, resetLink)

	if err := utils.SendEmail(
		h.Cfg.SMTPHost,
		h.Cfg.SMTPPort,
		h.Cfg.SMTPUsername,
		h.Cfg.SMTPPassword,
		h.Cfg.SMTPFrom,
		user.Email,
		"Reset your Common Ground password",
		body,
	); err != nil {
		utils.LogError("[Auth] Failed to send password reset email to %s: %v", user.Email, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not send reset email"})
		return
	}

	c.JSON(http.StatusOK, ok)
}

func (h *Handler) ResetPassword(c *gin.Context) {
	var req models.ResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var resetToken models.PasswordResetToken
	if err := h.DB.Where("token = ? AND used = false", req.Token).First(&resetToken).Error; err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid or expired reset token"})
		return
	}

	if time.Now().After(resetToken.ExpiresAt) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid or expired reset token"})
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not reset password"})
		return
	}

	if err := h.DB.Model(&models.User{}).Where("id = ?", resetToken.UserID).Update("password_hash", string(hash)).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "could not reset password"})
		return
	}

	h.DB.Model(&resetToken).Update("used", true)

	c.JSON(http.StatusOK, gin.H{"message": "Password reset successfully."})
}
