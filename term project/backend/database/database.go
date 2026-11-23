package database

import (
	"backend/models"
	"backend/utils"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func Connect(databaseURL string) (*gorm.DB, error) {
	utils.LogInfo("[Database] Connecting to PostgreSQL...")

	db, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{
		DisableForeignKeyConstraintWhenMigrating: true,
	})
	if err != nil {
		utils.LogError("[Database] Failed to open PostgreSQL connection: %v", err)
		return nil, err
	}

	sqlDB, err := db.DB()
	if err != nil {
		utils.LogError("[Database] Failed to access underlying SQL DB: %v", err)
		return nil, err
	}

	if err := sqlDB.Ping(); err != nil {
		utils.LogError("[Database] PostgreSQL ping failed: %v", err)
		return nil, err
	}

	utils.LogSuccess("[Database] Connected to PostgreSQL successfully")

	utils.LogInfo("[Database] Running database migrations...")

	err = db.AutoMigrate(
		&models.User{},
		&models.Article{},
		&models.ArticleReaction{},
		&models.Comment{},
		&models.Event{},
		&models.MediaAsset{},
		&models.ArchivedPDF{},
		&models.PasswordResetToken{},
		&models.LiveStream{},
	)
	if err != nil {
		utils.LogError("[Database] AutoMigrate failed: %v", err)
		return nil, err
	}

	utils.LogSuccess("[Database] Database migrations completed successfully")

	return db, nil
}

func Close(db *gorm.DB) {
	if db == nil {
		return
	}

	sqlDB, err := db.DB()
	if err != nil {
		utils.LogError("[Database] Failed to get underlying SQL DB: %v", err)
		return
	}

	if err := sqlDB.Close(); err != nil {
		utils.LogError("[Database] Failed to close connection pool: %v", err)
		return
	}

	utils.LogSuccess("[Database] Connection pool closed")
}
