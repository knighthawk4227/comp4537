// All user-facing text lives here, so the page scripts contain no hardcoded messages.
// Use msg('key', { name: value }) to fill {name} placeholders.
window.MESSAGES = {
  appTitle: 'Product Watch Alerts',
  loading: 'Working…',
  networkError: 'Cannot reach the server. Check your connection and try again.',
  genericError: 'Something went wrong. Please try again.',
  sessionExpired: 'Your session has expired. Please log in again.',

  // Login / register
  loginFailed: 'Login failed',
  loginOk: 'Logged in — redirecting…',
  registerOk: 'Account created — you can log in now.',
  registerFailed: 'Registration failed',
  invalidEmail: 'Enter a valid email address.',
  passwordRequired: 'Enter your password.',
  passwordTooShort: 'Password must be at least 8 characters.',
  nameTooLong: 'Name must be 100 characters or fewer.',

  // Usage / free calls
  freeCallsExceeded:
    'You have used all {limit} free API calls. Your service will continue, but your free allowance has been exhausted.',
  freeCallsRemaining: '{remaining} of {limit} free calls left',
  freeCallsNone: '0 of {limit} free calls left',

  // Product + AI
  sampleProduct: 'Sample product (AI demo only — load a real Shopify product to save watches)',
  productUrlRequired: 'Paste a Shopify product URL that starts with https://',
  productLoaded: 'Loaded {title} from {shop}.',
  productLoadFailed: 'Could not load that product.',
  watchTextRequired: 'Describe what you want to watch for.',
  watchTextTooLong: 'Keep the request under 500 characters.',
  aiFailed: 'The AI could not parse that request.',
  saveNeedsRealProduct: 'Load a real Shopify product first. The sample product cannot be watched.',
  watchSaved: 'Watch saved.',
  watchSaveFailed: 'Could not save the watch.',

  // Watches
  noWatches: 'You are not watching anything yet.',
  watchesLoadFailed: 'Could not load your watches.',
  watchUpdated: 'Watch updated.',
  watchUpdateFailed: 'Could not update the watch.',
  watchDeleted: 'Watch deleted.',
  watchDeleteFailed: 'Could not delete the watch.',
  watchRearmed: 'Watch re-armed.',
  confirmDelete: 'Delete this watch?',
  thresholdRequired: 'Enter a target price greater than 0 for "price below".',
  statusWatching: 'Watching',
  statusTriggered: 'Triggered',
  conditionBackInStock: 'Back in stock',
  conditionPriceBelow: 'Price below {price}',
  conditionAnyDrop: 'Any price drop',
  conditionPriceBelowOption: 'Price below…',
  yes: 'Yes',
  no: 'No',
  fromShop: '— {shop}',
  userWithEmail: '{name} ({email})',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  remove: 'Delete',
  rearm: 'Re-arm',
  checkNowDone: 'Checked {count} product(s).',
  checkNowFailed: 'Check failed.',

  // Alerts
  noAlerts: 'No alerts yet.',
  alertsMarkedSeen: 'Alerts marked as seen.',
  open: 'Open',

  // Password
  passwordChanged: 'Password changed.',
  passwordChangeFailed: 'Could not change the password.',

  // Admin
  adminLoadFailed: 'Could not load admin statistics.',
  noData: 'No data yet.',
};

window.msg = (key, vars = {}) =>
  (window.MESSAGES[key] ?? key).replace(/\{(\w+)\}/g, (_m, name) => (name in vars ? String(vars[name]) : `{${name}}`));
