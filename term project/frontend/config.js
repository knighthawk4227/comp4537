// Local dev talks to the local API; any other host uses the hosted API.
window.API_BASE =
  location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : 'https://api.mitchellschoolwork.net';
