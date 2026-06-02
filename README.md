# SAHTI - Medical Management Platform

A comprehensive multi-role healthcare management application built with Next.js 16, React 19, TypeScript, and Tailwind CSS. SAHTI enables seamless communication and coordination between patients, medical assistants, and physicians through an intuitive, role-based interface.

## Overview

SAHTI is a production-ready medical appointment and consultation management system supporting three distinct user roles with specialized workflows. The platform emphasizes security, accessibility, and user experience across all roles.

## Key Features

### Patient Portal
- **Dashboard**: Quick access to upcoming appointments and recent medical documents
- **Appointment Management**: Book, reschedule, and cancel appointments
- **Medical Records**: Secure access to personal medical documents and history
- **Virtual Waiting Room**: Join teleconsultations with doctors
- **Profile Management**: Update personal, medical, security, and notification preferences
- **Doctor Discovery**: Browse and select available physicians

### Medical Assistant Interface
- **Dashboard**: Overview of daily statistics and workflow metrics
- **Appointment Scheduling**: Create, modify, and manage all appointments
- **Patient Registry**: Comprehensive patient database management
- **Waiting Room Management**: Organize virtual consultation queues
- **Admin Settings**: Configure assistant-specific preferences

### Physician Workspace
- **Dashboard**: Daily consultation schedule and key metrics
- **Appointment Management**: View and manage patient appointments
- **Patient Records**: Access complete patient medical histories
- **Virtual Waiting Room**: Call patients and initiate consultations
- **Telemedicine Interface**: Integrated video consultation capabilities
- **Document Management**: Create and manage prescriptions, certificates, and medical reports
- **Availability Management**: Configure working hours and availability

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | Next.js | 16.2.4 |
| **Runtime** | React | 19.2.4 |
| **Language** | TypeScript | 5.7.3 |
| **Styling** | Tailwind CSS | 4.2.0 |
| **UI Components** | shadcn/ui | Latest |
| **Icons** | Lucide React | 0.564.0 |
| **Forms** | React Hook Form | 7.54.1 |
| **Validation** | Zod | 3.24.1 |
| **Charts** | Recharts | 2.15.0 |
| **Theming** | next-themes | 0.4.6 |
| **Notifications** | Sonner | 1.7.1 |

## Project Structure

```
├── app/
│   ├── layout.tsx                 # Root layout with theme & analytics
│   ├── page.tsx                   # Home page - role selection
│   ├── login/[role]/             # Role-based authentication
│   ├── patient/                  # Patient dashboard & features
│   │   ├── appointments/
│   │   ├── consultation/
│   │   ├── doctors/
│   │   ├── documents/
│   │   └── profile/              # Multi-tab profile management
│   ├── assistant/                # Medical assistant interface
│   │   ├── appointments/
│   │   ├── patients/
│   │   └── waiting-room/
│   └── doctor/                   # Physician workspace
│       ├── appointments/
│       ├── consultations/
│       ├── documents/
│       ├── patients/
│       └── waiting-room/
├── components/
│   ├── shared/                   # Reusable layout components
│   │   ├── bottom-nav.tsx       # Mobile navigation (patients/assistants)
│   │   ├── header.tsx
│   │   ├── notification-bell.tsx
│   │   ├── search-bar.tsx
│   │   └── theme-toggle.tsx
│   ├── ui/                       # shadcn/ui component library
│   └── theme-provider.tsx        # Next.js themes integration
├── lib/
│   ├── data/                     # Mock data & data layer
│   │   ├── patients.ts
│   │   ├── doctors.ts
│   │   ├── appointments.ts
│   │   ├── documents.ts
│   │   ├── waiting-room.ts
│   │   ├── users.ts
│   │   └── index.ts              # Central export & Firebase notes
│   └── utils.ts                  # Utility functions (cn, classname merging)
├── hooks/                        # Custom React hooks
│   ├── use-mobile.ts            # Mobile breakpoint detection
│   └── use-toast.ts             # Toast notifications
└── public/                       # Static assets
```

## Getting Started

### Prerequisites
- Node.js 18+ or compatible runtime
- pnpm (recommended) or npm/yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd sahti

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

The application will be available at `http://localhost:3000`

### Demo Mode

The application runs in demo mode by default. You can log in with any email and password combination:

```
Email: any@email.com
Password: any-password
```

Each role provides access to the corresponding dashboard and features.

## Available Scripts

```bash
# Development
pnpm dev              # Start development server with HMR
pnpm build            # Build for production
pnpm start            # Run production build

# Code Quality
pnpm lint             # Run ESLint for code quality checks
```

## Role-Based Access Control

The application implements three distinct user roles with isolated navigation and feature sets:

### Route Structure
- **Patients**: `/patient/*` - Bottom navigation, mobile-first design
- **Assistants**: `/assistant/*` - Bottom navigation, mobile-first design
- **Physicians**: `/doctor/*` - Desktop sidebar, desktop-first design

### Authentication
- Currently demo-mode (all credentials accepted)
- Ready for Firebase Authentication integration
- Role-based routing prevents cross-role access

## Internationalization

The application is currently localized to **French** (language code: `fr`). All UI text, labels, and descriptions are in French. Future versions can expand language support through i18n libraries.

## Responsive Design

- **Mobile First**: Optimized for small screens with bottom navigation
- **Tablet**: Enhanced layout with better spacing
- **Desktop**: Full-width layouts with sidebars (especially for physician workspace)
- **Accessibility**: Semantic HTML, ARIA labels, keyboard navigation

## Dark Mode Support

The application includes full light/dark mode support via `next-themes`:
- System preference detection
- Manual toggle in all interfaces
- Persistent user preference storage
- Smooth transitions between themes

## Future Integration Points

The application is architected for easy integration with backend services:

### Data Layer Replacement
Current mock data in `lib/data/*` can be replaced with:
- **Firebase Firestore** (recommended in codebase)
- **Supabase PostgreSQL**
- **AWS DynamoDB**
- **Custom REST/GraphQL API**

### Authentication
Replace demo mode with:
- Firebase Authentication
- Supabase Auth
- Auth0
- Custom JWT-based auth

### Real-Time Features
Add real-time capabilities for:
- Waiting room status updates
- Appointment changes
- Document uploads
- Video/chat in consultations

## Component Library

The project includes a complete shadcn/ui component library with 50+ components:
- Form elements (Input, Select, Checkbox, Radio, etc.)
- Display components (Card, Badge, Avatar, etc.)
- Overlay components (Dialog, Drawer, Popover, etc.)
- Advanced components (Command, Carousel, Calendar, etc.)

All components are fully customizable through Tailwind CSS configuration.

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance Optimizations

- Next.js 16 with Turbopack (default bundler)
- Image optimization via Next.js
- Code splitting and lazy loading
- Efficient CSS with Tailwind v4
- React 19.2 optimizations

## Security Considerations

- Secure password input fields (show/hide toggle)
- Protected medical data access (role-based)
- HTTPS ready (production deployment)
- CORS configuration required for external APIs
- Input validation via Zod schemas

## Contributing

Guidelines for contributing to SAHTI:
1. Follow the established folder structure
2. Use TypeScript for all new code
3. Maintain existing component patterns
4. Test across mobile and desktop viewports
5. Ensure accessibility standards (WCAG 2.1)

## License

[Add your license information here]

## Support & Contact

For issues, feature requests, or questions, please reach out through the project's issue tracker.

## Deployment

The application is ready for deployment to Vercel or any Node.js hosting platform:

```bash
# Deploy to Vercel
vercel deploy

# Or build and deploy to custom infrastructure
pnpm build
pnpm start
```

## Version

**Current Version**: 1.0.0  
**Last Updated**: May 2026
