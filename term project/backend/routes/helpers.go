package routes

import (
	"backend/models"
	"fmt"
	"regexp"
	"strings"

	"gorm.io/gorm"
)

var nonSlugChars = regexp.MustCompile(`[^a-z0-9]+`)

func slugify(input string) string {
	slug := strings.ToLower(strings.TrimSpace(input))
	slug = nonSlugChars.ReplaceAllString(slug, "-")
	slug = strings.Trim(slug, "-")
	return slug
}

func uniqueArticleSlug(db *gorm.DB, title string, excludeID uint) (string, error) {
	base := slugify(title)
	if base == "" {
		base = "article"
	}
	slug := base

	for i := 0; ; i++ {
		var count int64
		query := db.Model(&models.Article{}).Where("slug = ?", slug)
		if excludeID != 0 {
			query = query.Where("id <> ?", excludeID)
		}

		if err := query.Count(&count).Error; err != nil {
			return "", err
		}
		if count == 0 {
			return slug, nil
		}

		slug = fmt.Sprintf("%s-%d", base, i+2)
	}
}

func uniqueEventSlug(db *gorm.DB, title string, excludeID uint) (string, error) {
	base := slugify(title)
	if base == "" {
		base = "event"
	}
	slug := base

	for i := 0; ; i++ {
		var count int64
		query := db.Model(&models.Event{}).Where("slug = ?", slug)
		if excludeID != 0 {
			query = query.Where("id <> ?", excludeID)
		}

		if err := query.Count(&count).Error; err != nil {
			return "", err
		}
		if count == 0 {
			return slug, nil
		}

		slug = fmt.Sprintf("%s-%d", base, i+2)
	}
}
