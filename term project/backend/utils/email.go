package utils

import (
	"fmt"
	"net/smtp"
)

// SendEmail sends an HTML email via SMTP using STARTTLS (port 587).
func SendEmail(host string, port int, username, password, from, to, subject, htmlBody string) error {
	addr := fmt.Sprintf("%s:%d", host, port)
	auth := smtp.PlainAuth("", username, password, host)

	msg := []byte(fmt.Sprintf(
		"From: %s\r\nTo: %s\r\nSubject: %s\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n%s",
		from, to, subject, htmlBody,
	))

	return smtp.SendMail(addr, auth, from, []string{to}, msg)
}
