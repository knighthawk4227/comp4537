package utils

import (
	"fmt"
	"io"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"sync"
	"time"

	"gopkg.in/natefinch/lumberjack.v2"
)

var (
	FileLogger  *log.Logger
	ErrorLogger *log.Logger

	ansi   = regexp.MustCompile(`\x1b\[[0-9;]*m`)
	logDir = "logs"

	loggerMutex sync.Mutex
	initOnce    sync.Once
)

var LogLevel = LogWarnLevel // Change to LogInfoLevel if you want info logs by default.

const (
	LogErrorLevel = iota
	LogWarnLevel
	LogInfoLevel
	LogDebugLevel
)

// ANSI color codes
const (
	colorReset  = "\033[0m"
	colorRed    = "\033[31m"
	colorYellow = "\033[33m"
	colorGreen  = "\033[32m"
	colorCyan   = "\033[36m"
)

// cleanWriter strips ANSI colors for file logs.
type cleanWriter struct {
	target io.Writer
}

func (cw cleanWriter) Write(p []byte) (int, error) {
	clean := ansi.ReplaceAll(p, []byte(""))

	_, err := cw.target.Write(clean)
	if err != nil {
		return 0, err
	}

	// Return len(p), not len(clean), because callers expect the count
	// to represent the original bytes they asked us to write.
	return len(p), nil
}

// dualWriter sends logs to console and the main log file.
type dualWriter struct {
	consoleWriter io.Writer
	fileWriter    io.Writer
}

func (dw dualWriter) Write(p []byte) (int, error) {
	loggerMutex.Lock()
	defer loggerMutex.Unlock()

	if _, err := dw.consoleWriter.Write(p); err != nil {
		return 0, err
	}

	if _, err := dw.fileWriter.Write(p); err != nil {
		return 0, err
	}

	return len(p), nil
}

func InitSessionLogger() {
	initOnce.Do(func() {
		if err := os.MkdirAll(logDir, 0755); err != nil {
			log.Printf("[WARN] failed to create log directory %q: %v", logDir, err)
		}

		setupLogger()
		go dailyLogRolloverWatcher()
	})
}

func setupLogger() {
	mainName := time.Now().Format("2006-01-02_15-04-05") + ".log"
	mainPath := filepath.Join(logDir, mainName)

	errorName := "errors_" + time.Now().Format("2006-01-02") + ".log"
	errorPath := filepath.Join(logDir, errorName)

	mainRotating := &lumberjack.Logger{
		Filename:   mainPath,
		MaxSize:    10, // MB
		MaxBackups: 14,
		MaxAge:     7, // days
		Compress:   true,
	}

	errorRotating := &lumberjack.Logger{
		Filename:   errorPath,
		MaxSize:    5, // MB
		MaxBackups: 30,
		MaxAge:     30, // days
		Compress:   true,
	}

	fileLogger := log.New(
		cleanWriter{target: mainRotating},
		"",
		log.Ldate|log.Ltime|log.Lshortfile,
	)

	errorLogger := log.New(
		cleanWriter{target: errorRotating},
		"ERROR: ",
		log.Ldate|log.Ltime|log.Lshortfile,
	)

	multi := dualWriter{
		consoleWriter: os.Stdout,
		fileWriter:    cleanWriter{target: mainRotating},
	}

	loggerMutex.Lock()
	FileLogger = fileLogger
	ErrorLogger = errorLogger
	log.SetOutput(multi)
	log.SetFlags(log.Ldate | log.Ltime)
	loggerMutex.Unlock()

	// Use log.Printf directly so this message is not filtered by LogLevel.
	log.Printf(
		colorCyan+"[INFO]  "+colorReset+"Logging session to %s, errors to %s",
		mainPath,
		errorPath,
	)
}

func dailyLogRolloverWatcher() {
	for {
		now := time.Now()

		nextMidnight := time.Date(
			now.Year(),
			now.Month(),
			now.Day()+1,
			0,
			0,
			0,
			0,
			now.Location(),
		)

		time.Sleep(time.Until(nextMidnight))
		setupLogger()
	}
}

func LogInfo(msg string, v ...any) {
	if LogLevel < LogInfoLevel {
		return
	}

	log.Printf(colorCyan+"[INFO]  "+colorReset+msg, v...)
}

func LogSuccess(msg string, v ...any) {
	log.Printf(colorGreen+"[ OK ]  "+colorReset+msg, v...)
}

func LogWarn(msg string, v ...any) {
	if LogLevel < LogWarnLevel {
		return
	}

	log.Printf(colorYellow+"[WARN]  "+colorReset+msg, v...)
}

func LogError(msg string, v ...any) {
	log.Printf(colorRed+"[ERROR] "+colorReset+msg, v...)

	loggerMutex.Lock()
	errLogger := ErrorLogger
	loggerMutex.Unlock()

	if errLogger != nil {
		errLogger.Printf(msg, v...)
	}
}

func LogDebug(msg string, v ...any) {
	if LogLevel < LogDebugLevel {
		return
	}

	log.Printf(colorCyan+"[DEBUG] "+colorReset+msg, v...)
}

func SetLogLevel(level int) error {
	if level < LogErrorLevel || level > LogDebugLevel {
		return fmt.Errorf("invalid log level: %d", level)
	}

	LogLevel = level
	return nil
}
