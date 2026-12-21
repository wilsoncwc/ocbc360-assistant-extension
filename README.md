# OCBC360 Assistant Extension

This Firefox extension is designed to assist users in calculating the save bonus for the OCBC360 bank account by extracting balance information directly from the OCBC banking website.

## Features

- Automatically extracts the following balance information:
  - Current Month Average Daily Balance
  - Average Daily Balance Increase vs. Last Month
  - Available Balance
- Estimates the average balance needed for the remaining days and includes a lightweight month-end projection chart.
- Uses last month's average plus a configurable increase by default, with an optional fixed target for Current Month Average Daily Balance.
- Shows the calculation assumptions alongside the projection.
- Reads balance information from the active OCBC page; estimates are informational and are not official OCBC recommendations.

## Project Structure

```
ocbc360-assistant-extension
├── src
│   ├── content.js          # Logic for extracting balances from the DOM
│   ├── background.js       # Background script for managing events
│   └── popup
│       ├── popup.html      # HTML structure for the popup interface
│       └── popup.js        # JavaScript logic for the popup
├── manifest.json           # Configuration file for the Firefox extension
├── package.json            # Configuration file for npm
└── README.md               # Documentation for the project
```

## Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```
   cd ocbc360-assistant-extension
   ```
3. Install dependencies:
   ```
   npm install
   ```

## Usage

1. Load the extension in Firefox:
   - Go to `about:debugging#/runtime/this-firefox`.
   - Click on "Load Temporary Add-on".
   - Select the `manifest.json` file from the project directory.

2. Navigate to the OCBC banking website and open the extension popup to view the extracted balance information.

## Contributing

Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License

This project is licensed under the MIT License. See the LICENSE file for details.