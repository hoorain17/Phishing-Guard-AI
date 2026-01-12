# PhishGuard AI - System Architecture

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture Layers](#architecture-layers)
3. [Component Structure](#component-structure)
4. [Data Flow Architecture](#data-flow-architecture)
5. [Authentication System](#authentication-system)
6. [Email Scanning System](#email-scanning-system)
7. [State Management](#state-management)
8. [API Integrations](#api-integrations)
9. [Security Architecture](#security-architecture)
10. [Implementation Steps](#implementation-steps)
11. [Deployment Architecture](#deployment-architecture)
12. [Future Enhancements](#future-enhancements)

---

## System Overview

### Purpose
PhishGuard AI is a real-time email threat detection system that automatically analyzes incoming emails using AI-powered forensic analysis to identify phishing attempts, social engineering, and malicious content.

### Technology Stack
- **Frontend Framework**: React 19.2.3 with TypeScript
- **Build Tool**: Vite 6.2.0
- **AI Service**: OpenAI API (GPT-4o-mini)
- **Email Integration**: Gmail API (OAuth 2.0)
- **Styling**: Tailwind CSS (via CDN)
- **Charts**: Recharts 3.6.0

### Key Features
- User authentication (Signup/Login)
- Real-time email monitoring
- Automatic threat analysis
- Threat level notifications (HIGH/CRITICAL only)
- Email history and incident logs
- Configurable sync frequency
- Manual email inspection

---

## Architecture Layers

### Layer 1: Presentation Layer (UI Components)
```
┌─────────────────────────────────────────┐
│         React Components                │
├─────────────────────────────────────────┤
│  - Layout (Navigation, Header)         │
│  - Login/Signup (Authentication)       │
│  - EmailList (Inbox Display)            │
│  - AnalysisView (Threat Details)        │
│  - SettingsModal (Configuration)        │
└─────────────────────────────────────────┘
```

**Responsibilities:**
- User interface rendering
- User interaction handling
- Visual feedback and notifications
- State presentation

### Layer 2: Application Logic Layer (App.tsx)
```
┌─────────────────────────────────────────┐
│         Application State               │
├─────────────────────────────────────────┤
│  - Authentication State                 │
│  - Email State Management               │
│  - Analysis State                       │
│  - UI State (modals, pages)             │
│  - Configuration State                  │
└─────────────────────────────────────────┘
```

**Responsibilities:**
- State orchestration
- Business logic coordination
- Event handling
- Data flow management

### Layer 3: Service Layer
```
┌─────────────────────────────────────────┐
│         Service Modules                 │
├─────────────────────────────────────────┤
│  - authService.ts (User Management)     │
│  - geminiService.ts (AI Analysis)        │
│  - gmailService.ts (Email Fetching)     │
│  - mailService.ts (Email Sync)          │
└─────────────────────────────────────────┘
```

**Responsibilities:**
- External API communication
- Data transformation
- Business logic abstraction
- Error handling

### Layer 4: Data Layer
```
┌─────────────────────────────────────────┐
│         Data Storage                    │
├─────────────────────────────────────────┤
│  - localStorage (Client-side)           │
│    - User sessions                      │
│    - Email history                      │
│    - Analyzed email IDs                 │
│    - Configuration                      │
│  - External APIs                        │
│    - OpenAI API                         │
│    - Gmail API                         │
└─────────────────────────────────────────┘
```

---

## Component Structure

### Component Hierarchy
```
App.tsx (Root Component)
├── Authentication Guard
│   ├── Login.tsx
│   └── Signup.tsx
└── Main Application
    └── Layout.tsx
        ├── Sidebar Navigation
        ├── Header (User Info, Logout)
        └── Content Area
            ├── Dashboard
            │   ├── Connection Status
            │   └── EmailList.tsx
            ├── History
            │   └── Incident Logs
            └── AnalysisView.tsx (Modal)
                └── Threat Details
```

### Component Details

#### 1. App.tsx (Root Component)
**Purpose**: Main application orchestrator

**State Management:**
- `isAuthenticated`: Authentication status
- `currentUser`: Current logged-in user
- `connectionMode`: Email connection status (NONE, GMAIL_OAUTH)
- `emails`: List of fetched emails
- `analysisResult`: Current analysis result
- `history`: Analysis history
- `analyzedEmailIds`: Set of analyzed email IDs
- `emailRiskLevels`: Map of email ID to risk level
- `threatNotification`: Current threat notification

**Key Functions:**
- `handleConnectGmail()`: Initiates Gmail OAuth connection
- `fetchInbox()`: Fetches emails from Gmail
- `handleAnalysis()`: Analyzes email content
- `autoScanNewEmails()`: Automatically scans new emails
- `saveToHistory()`: Persists analysis results

#### 2. Layout.tsx
**Purpose**: Application shell with navigation

**Props:**
- `activePage`: Current page (DASHBOARD, HISTORY)
- `onPageChange`: Page navigation handler
- `isConnected`: Gmail connection status
- `currentUser`: User information
- `onLogout`: Logout handler

**Features:**
- Sidebar navigation
- Header with user info
- System status indicator
- Settings access

#### 3. EmailList.tsx
**Purpose**: Displays email inbox with threat indicators

**Props:**
- `emails`: Array of email data
- `onSelect`: Email selection handler
- `isLoading`: Loading state
- `onRefresh`: Refresh handler
- `analyzedEmails`: Set of analyzed email IDs
- `emailRiskLevels`: Map of email risk levels

**Features:**
- Real-time email list
- Threat level badges
- Status indicators
- Manual inspection button

#### 4. AnalysisView.tsx
**Purpose**: Detailed threat analysis display

**Props:**
- `result`: AnalysisResult object
- `onReset`: Close handler

**Features:**
- Risk score visualization
- Detailed threat breakdown
- Sender analysis
- Content analysis
- URL analysis
- Security flags
- Recommendations

#### 5. Login.tsx / Signup.tsx
**Purpose**: User authentication

**Features:**
- Email/password validation
- Error handling
- Session management
- Navigation between login/signup

---

## Data Flow Architecture

### Email Scanning Flow
```
┌─────────────┐
│  Gmail API  │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  fetchInbox()   │
│  (mailService)  │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  EmailList.tsx  │
│  (Display)      │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ autoScanNewEmails│
│  (Background)   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│ handleAnalysis() │
│  (AI Analysis)  │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  OpenAI API     │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  Risk Assessment│
└──────┬──────────┘
       │
       ├─── HIGH/CRITICAL ──► Notification
       │
       └─── All Levels ──► History Storage
```

### Authentication Flow
```
┌──────────────┐
│   User       │
└──────┬───────┘
       │
       ▼
┌─────────────────┐
│  Login/Signup   │
│   Component     │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  authService    │
│  (Validation)   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  localStorage   │
│  (Session)      │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐
│  App.tsx        │
│  (Auth Guard)   │
└─────────────────┘
```

---

## Authentication System

### Architecture
```
┌─────────────────────────────────────────┐
│         Authentication Layer            │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────────┐    ┌──────────────┐ │
│  │   Login.tsx  │    │  Signup.tsx  │ │
│  └──────┬───────┘    └──────┬───────┘ │
│         │                   │          │
│         └─────────┬─────────┘          │
│                   │                    │
│                   ▼                    │
│         ┌──────────────────┐          │
│         │  authService.ts  │          │
│         └────────┬─────────┘          │
│                  │                     │
│                  ▼                     │
│         ┌──────────────────┐          │
│         │   localStorage   │          │
│         │  - User Data     │          │
│         │  - Session Token │          │
│         └──────────────────┘          │
└─────────────────────────────────────────┘
```

### Implementation Details

#### authService.ts Structure
```typescript
authService = {
  signup(email, password, name): Promise<User>
  login(email, password): Promise<User>
  logout(): void
  isAuthenticated(): boolean
  getCurrentUser(): User | null
}
```

#### Data Storage
- **Users**: `localStorage.getItem('phishguard_users')`
- **Passwords**: `localStorage.getItem('phishguard_passwords')` (⚠️ In production, use hashed passwords)
- **Session**: `localStorage.getItem('phishguard_auth')`
- **Current User**: `localStorage.getItem('phishguard_user')`

#### Security Considerations
- ⚠️ **Current**: Passwords stored in plain text (localStorage)
- ✅ **Production**: Implement password hashing (bcrypt)
- ✅ **Production**: Use secure session tokens (JWT)
- ✅ **Production**: Implement backend API for authentication
- ✅ **Production**: Add email verification
- ✅ **Production**: Add password reset functionality

---

## Email Scanning System

### Architecture
```
┌─────────────────────────────────────────┐
│      Email Scanning Pipeline            │
├─────────────────────────────────────────┤
│                                         │
│  1. Email Fetching                      │
│     ┌──────────────────┐               │
│     │  Gmail API       │               │
│     │  (OAuth 2.0)     │               │
│     └────────┬─────────┘               │
│              │                          │
│              ▼                          │
│     ┌──────────────────┐               │
│     │  fetchRecentEmails│               │
│     │  (gmailService)   │               │
│     └────────┬─────────┘               │
│              │                          │
│              ▼                          │
│     ┌──────────────────┐               │
│     │  EmailList.tsx   │               │
│     │  (Display)       │               │
│     └────────┬─────────┘               │
│              │                          │
│  2. Auto-Analysis                       │
│              ▼                          │
│     ┌──────────────────┐               │
│     │ autoScanNewEmails│               │
│     │  (Background)    │               │
│     └────────┬─────────┘               │
│              │                          │
│              ▼                          │
│     ┌──────────────────┐               │
│     │  handleAnalysis() │               │
│     └────────┬─────────┘               │
│              │                          │
│  3. AI Analysis                         │
│              ▼                          │
│     ┌──────────────────┐               │
│     │  OpenAI API      │               │
│     │  (GPT-4o-mini)   │               │
│     └────────┬─────────┘               │
│              │                          │
│              ▼                          │
│     ┌──────────────────┐               │
│     │  Risk Assessment │               │
│     └────────┬─────────┘               │
│              │                          │
│              ├── HIGH/CRITICAL ──► Notification
│              │                          │
│              └── All ──► History        │
└─────────────────────────────────────────┘
```

### Polling Mechanism
```typescript
// Polling intervals based on syncFrequency
const intervals = {
  'realtime': 30000,    // 30 seconds
  '5m': 300000,         // 5 minutes
  '15m': 900000,        // 15 minutes
  'manual': null        // No polling
};
```

### Analysis Process

#### Step 1: Email Detection
- Fetches emails from Gmail API
- Compares against `analyzedEmailIds` Set
- Identifies new emails

#### Step 2: Analysis Execution
- Calls `analyzeEmail()` with email content
- Sends to OpenAI API with structured prompt
- Receives JSON response with risk assessment

#### Step 3: Result Processing
- Parses analysis result
- Marks email as analyzed
- Stores risk level in `emailRiskLevels` Map
- Saves to history

#### Step 4: Notification
- Checks risk level
- Shows notification only for HIGH/CRITICAL
- Auto-dismisses after 10 seconds

---

## State Management

### State Structure
```typescript
// Authentication State
isAuthenticated: boolean
currentUser: User | null
showSignup: boolean

// Email State
emails: EmailData[]
isFetchingEmails: boolean
connectionMode: ConnectionMode

// Analysis State
analysisResult: AnalysisResult | null
isAnalyzing: boolean
history: AnalysisResult[]
analyzedEmailIds: Set<string>
emailRiskLevels: Map<string, RiskLevel>

// UI State
activePage: AppPage
showSettings: boolean
error: string | null
threatNotification: AnalysisResult | null

// Configuration State
mailConfig: MailConfig
```

### State Persistence
```typescript
// localStorage Keys
'phishguard_auth'              // Authentication status
'phishguard_user'              // Current user
'phishguard_users'             // All users
'phishguard_passwords'         // User passwords (⚠️ insecure)
'phishguard_history'           // Analysis history
'phishguard_analyzed_emails'   // Analyzed email IDs
'phishguard_mail_config'       // Email configuration
```

### State Flow
```
User Action
    │
    ▼
Event Handler (App.tsx)
    │
    ▼
State Update (useState)
    │
    ├───► Component Re-render
    │
    └───► localStorage (Persistence)
```

---

## API Integrations

### 1. OpenAI API Integration

#### Service: `geminiService.ts`
**Purpose**: Email threat analysis using AI

**Endpoint**: `https://api.openai.com/v1/chat/completions`

**Request Structure:**
```typescript
{
  model: "gpt-4o-mini",
  messages: [
    {
      role: "system",
      content: "You are a cybersecurity forensic analyst..."
    },
    {
      role: "user",
      content: "Analyze email: [email content]"
    }
  ],
  response_format: { type: "json_object" },
  temperature: 0.3
}
```

**Response Structure:**
```typescript
{
  riskScore: number (0-100),
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  summary: string,
  senderAnalysis: {...},
  contentAnalysis: {...},
  urlAnalysis: {...},
  flags: [...],
  verdict: string,
  recommendations: string[]
}
```

**Error Handling:**
- 400: Invalid request
- 401/403: Invalid API key
- 404: Model not found
- 429: Rate limit exceeded

### 2. Gmail API Integration

#### Service: `gmailService.ts`
**Purpose**: Email fetching via Gmail API

**Authentication**: OAuth 2.0
- Client ID: Configured in `gmailService.ts`
- Scopes: `gmail.readonly`, `gmail.send`

**Endpoints Used:**
- `gapi.client.gmail.users.messages.list` - List emails
- `gapi.client.gmail.users.messages.get` - Get email details

**Request Flow:**
```
1. initGmailAuth() - Initialize Gmail API
2. handleAuthClick() - OAuth authentication
3. fetchRecentEmails() - Fetch email list
4. Get email details for each message
5. Decode email body (Base64)
6. Return EmailData[]
```

---

## Security Architecture

### Current Security Measures

#### 1. Authentication
- ✅ User session management
- ✅ Password validation
- ⚠️ Passwords stored in plain text (needs improvement)

#### 2. API Security
- ✅ API keys stored in environment variables
- ✅ OpenAI API key validation (format check)
- ✅ Gmail OAuth 2.0 secure authentication

#### 3. Data Security
- ✅ Client-side data encryption (localStorage)
- ⚠️ No server-side validation (client-only app)

### Security Improvements Needed

#### Production Checklist
- [ ] Implement password hashing (bcrypt)
- [ ] Add backend API for authentication
- [ ] Implement JWT tokens for sessions
- [ ] Add rate limiting
- [ ] Implement CORS policies
- [ ] Add input sanitization
- [ ] Implement email verification
- [ ] Add password reset functionality
- [ ] Encrypt sensitive data in localStorage
- [ ] Implement API key rotation
- [ ] Add audit logging

---

## Implementation Steps

### Phase 1: Foundation Setup
1. **Project Initialization**
   ```bash
   npm install
   npm run dev
   ```

2. **Environment Configuration**
   - Create `.env` file
   - Set `VITE_API_KEY` (OpenAI API key)
   - Configure Gmail Client ID

3. **Type Definitions**
   - Define TypeScript interfaces in `types.ts`
   - Set up enums (RiskLevel, AppPage, ConnectionMode)

### Phase 2: Authentication System
1. **Create authService.ts**
   - Implement signup/login functions
   - Set up localStorage persistence
   - Add session management

2. **Create Login/Signup Components**
   - Build UI components
   - Add form validation
   - Implement error handling

3. **Integrate with App.tsx**
   - Add authentication guard
   - Implement route protection
   - Add logout functionality

### Phase 3: Email Integration
1. **Gmail API Setup**
   - Configure OAuth 2.0
   - Implement `gmailService.ts`
   - Add email fetching logic

2. **Email Display**
   - Create `EmailList.tsx` component
   - Implement email rendering
   - Add refresh functionality

### Phase 4: AI Analysis
1. **OpenAI Integration**
   - Create `geminiService.ts` (renamed from Gemini)
   - Implement analysis function
   - Add error handling

2. **Analysis Display**
   - Create `AnalysisView.tsx`
   - Add risk visualization
   - Implement detailed breakdown

### Phase 5: Auto-Scanning
1. **Polling Mechanism**
   - Implement `autoScanNewEmails()`
   - Set up polling intervals
   - Add background processing

2. **Notification System**
   - Implement threat notifications
   - Add auto-dismiss logic
   - Filter by risk level

### Phase 6: State Management
1. **State Setup**
   - Define all state variables
   - Implement state persistence
   - Add state synchronization

2. **History Management**
   - Implement history storage
   - Add history display
   - Add purge functionality

### Phase 7: Configuration
1. **Settings Modal**
   - Create `SettingsModal.tsx`
   - Add configuration options
   - Implement save/load

2. **Configuration Persistence**
   - Store in localStorage
   - Load on app start
   - Apply configuration

---

## Deployment Architecture

### Current Architecture (Development)
```
┌─────────────────────────────────────────┐
│         Client-Side Application         │
│         (Single Page Application)       │
├─────────────────────────────────────────┤
│                                         │
│  ┌──────────────┐    ┌──────────────┐ │
│  │   Browser    │    │  localStorage│ │
│  │   (React)    │◄───┤  (Storage)   │ │
│  └──────┬───────┘    └──────────────┘ │
│         │                              │
│         ├──► OpenAI API                │
│         │                              │
│         └──► Gmail API                 │
└─────────────────────────────────────────┘
```

### Production Architecture (Recommended)
```
┌─────────────────────────────────────────┐
│         Frontend (React)                │
│         (Static Hosting)                │
└──────┬──────────────────────────────────┘
       │
       │ HTTPS
       │
┌──────▼──────────────────────────────────┐
│         Backend API                     │
│         (Node.js/Express)              │
├─────────────────────────────────────────┤
│  - Authentication                       │
│  - Email Processing                     │
│  - Analysis Queue                       │
│  - Database (PostgreSQL/MongoDB)       │
└──────┬──────────────────────────────────┘
       │
       ├──► OpenAI API
       │
       └──► Gmail API
```

### Deployment Steps

#### Frontend Deployment
1. **Build Application**
   ```bash
   npm run build
   ```

2. **Deploy to Hosting**
   - Vercel (Recommended)
   - Netlify
   - AWS S3 + CloudFront
   - GitHub Pages

3. **Environment Variables**
   - Set `VITE_API_KEY` in hosting platform
   - Configure CORS if needed

#### Backend Deployment (Future)
1. **API Server**
   - Node.js/Express
   - Authentication endpoints
   - Email processing queue
   - Database integration

2. **Database**
   - PostgreSQL (Recommended)
   - MongoDB (Alternative)
   - Redis (Caching)

3. **Infrastructure**
   - Docker containers
   - Kubernetes (Scalable)
   - AWS/GCP/Azure

---

## Future Enhancements

### Short-term (1-3 months)
1. **Backend API**
   - Move authentication to server
   - Implement proper password hashing
   - Add JWT tokens

2. **Database Integration**
   - Store users in database
   - Store analysis history
   - Add data persistence

3. **Enhanced Security**
   - Email verification
   - Password reset
   - Two-factor authentication

### Medium-term (3-6 months)
1. **Advanced Features**
   - Email filtering rules
   - Custom threat detection
   - Batch analysis
   - Export reports

2. **Performance**
   - Caching layer
   - Background workers
   - Rate limiting
   - Optimized polling

3. **Analytics**
   - Dashboard metrics
   - Threat trends
   - User statistics
   - Reporting

### Long-term (6-12 months)
1. **Enterprise Features**
   - Multi-user support
   - Team collaboration
   - Admin dashboard
   - Audit logs

2. **AI Improvements**
   - Custom model training
   - Threat pattern learning
   - Adaptive detection
   - False positive reduction

3. **Integration**
   - Slack notifications
   - Microsoft Teams
   - Webhook support
   - API for third-party

---

## File Structure

```
phishguard-ai/
├── index.html              # HTML entry point
├── index.tsx               # React entry point
├── App.tsx                 # Main application component
├── types.ts                # TypeScript type definitions
├── vite.config.ts          # Vite configuration
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript configuration
│
├── components/             # React components
│   ├── Layout.tsx         # Application layout
│   ├── Login.tsx          # Login component
│   ├── Signup.tsx         # Signup component
│   ├── EmailList.tsx      # Email inbox display
│   ├── AnalysisView.tsx   # Threat analysis view
│   └── SettingsModal.tsx  # Configuration modal
│
├── services/               # Business logic services
│   ├── authService.ts     # Authentication service
│   ├── geminiService.ts   # AI analysis service (OpenAI)
│   ├── gmailService.ts    # Gmail API integration
│   └── mailService.ts     # Email synchronization
│
└── ARCHITECTURE.md         # This document
```

---

## Conclusion

This architecture document provides a comprehensive overview of the PhishGuard AI system. The current implementation is a client-side application with localStorage persistence. For production use, it's recommended to implement a backend API for enhanced security, scalability, and data management.

### Key Takeaways
- ✅ Modular component architecture
- ✅ Service-based separation of concerns
- ✅ Real-time email monitoring
- ✅ AI-powered threat detection
- ⚠️ Needs backend for production
- ⚠️ Security improvements required

### Next Steps
1. Review and understand this architecture
2. Plan backend implementation
3. Enhance security measures
4. Prepare for production deployment
5. Implement monitoring and logging

---

**Document Version**: 1.0  
**Last Updated**: January 2025  
**Maintained By**: Development Team
