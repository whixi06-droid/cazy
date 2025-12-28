# Cazy Web App

Web application for Cazy decentralized messaging platform with QR code and phone number login.

## Features

- 🔐 **QR Code Login**: Scan QR code from mobile app to login
- 📱 **Phone Number Login**: Login with phone number and verification code
- 💬 **Real-time Chat**: Decentralized messaging interface
- 🎨 **Telegram-like UI**: Familiar and intuitive interface

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
web/
├── src/
│   ├── app/              # Next.js app directory
│   │   ├── page.tsx      # Home/login page
│   │   ├── chat/         # Chat page
│   │   └── layout.tsx    # Root layout
│   ├── components/       # React components
│   │   ├── auth/         # Authentication components
│   │   └── chat/         # Chat components
│   └── lib/              # Utilities and stores
│       ├── api/          # API clients
│       └── store/         # State management
├── public/               # Static assets
└── package.json
```

## Login Methods

### QR Code Login

1. Click "QR Code" tab
2. Scan QR code with Cazy mobile app
3. Approve login on mobile app
4. Automatically logged in on web

### Phone Number Login

1. Click "Phone" tab
2. Select country code
3. Enter phone number
4. Receive verification code via SMS
5. Enter code to complete login

## API Integration

The web app requires a backend API server. Update `NEXT_PUBLIC_API_URL` in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Development

### Tech Stack

- **Next.js 14**: React framework
- **TypeScript**: Type safety
- **Tailwind CSS**: Styling
- **Zustand**: State management
- **Axios**: HTTP client
- **QRCode.react**: QR code generation

### Available Scripts

- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm start`: Start production server
- `npm run lint`: Run ESLint

## Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## License

MIT

