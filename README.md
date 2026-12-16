# Travio – Smart Travel Companion Platform

## About the Project

Travio is a modern, responsive travel-planning web application developed using React 19 and Vite. It is designed to provide users with a unified platform to explore destinations, plan trips, book travel services, and manage their travel experiences.

The platform brings multiple travel-related services together, making travel planning easier, more organized, and more convenient.

## Key Objectives

- Simplify travel planning through a unified platform.
- Help users discover popular and hidden travel destinations.
- Provide convenient booking options for transportation and accommodation.
- Offer personalized travel recommendations and trip management.
- Allow users to save memories and track their travel achievements.

## Project Highlights

- Modern and responsive user interface.
- Personalized travel dashboard.
- Destination exploration and search.
- Integrated trip planning and booking.
- Interactive maps and weather information.
- Travel journals, wishlists, and achievement badges.

---

## Visual Showcase

<div align="center">

*A unified dark-glassmorphism travel workspace built for discovery, live weather intelligence, and seamless booking.*

| **Personalized Travel Dashboard** | **Explore Global Destinations** |
| :---: | :---: |
| <img src="docs/screenshots/homepage.png" alt="Travio Homepage Dashboard" width="100%" /> | <img src="docs/screenshots/explore.png" alt="Travio Explore Destinations" width="100%" /> |
| *Curated highlights, trip calendar, live weather card, and travel stats* | *Instant destination search, filters, surprise picks, and themed vibes* |

| **Book a Trip — Reservation Engine** | **GeoWeather & Interactive Map** |
| :---: | :---: |
| <img src="docs/screenshots/book-a-trip.png" alt="Travio Book a Trip Engine" width="100%" /> | <img src="docs/screenshots/geo-weather.png" alt="Travio GeoWeather Forecast" width="100%" /> |
| *Flights, trains, buses, cabs, luxury stays, and guided experiences* | *Live Open-Meteo forecasts paired with interactive Leaflet mapping* |

</div>

---

## Features and Functionalities

### 1. Authentication and User Management
- User registration and login.
- Demo account access.
- Password reset functionality.
- Protected routes for authenticated users.
- Individual user data management.

### 2. Destination Exploration
- Search and filter travel destinations.
- Explore popular destinations and hidden gems.
- View detailed destination information.
- Discover travel recommendations.

### 3. Booking Management
- Flight, train, bus, and cab booking.
- Hotel and experience reservations.
- Passenger and booking details.
- Simulated secure checkout and payment.
- OTP verification simulation.
- QR-coded tickets and e-ticket access.
- Booking cancellation and management.

### 4. Trip Planning
- Unified trip planner.
- Personalized trip management.
- Travel statistics and budget-related planning.

### 5. Weather and Maps
- Interactive maps using Leaflet.
- Weather forecasts through Open-Meteo.
- Location and destination information using OpenStreetMap.

### 6. Travel Journal and Wishlist
- Save favorite destinations.
- Create personal travel journal entries.
- Add travel photos and notes.
- Manage saved food recommendations.

### 7. Food and Activities
- Discover local food recommendations.
- Explore food trails and travel activities.

### 8. Gamification
- Earn achievement badges.
- Track travel milestones and statistics.

### 9. Additional Features
- Multi-language support.
- Responsive navigation.
- Personalized user profiles.
- AI-powered travel recommendations.

## Technology Stack

Travio is developed using modern frontend technologies and external APIs.

| Technology | Purpose |
|---|---|
| React 19 | Component-based frontend development |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| HTML5 | Web page structure |
| CSS3 | Styling and responsive layouts |
| React Router | Application routing |
| Redux Toolkit | State management |
| Context API | Shared application data |
| React Leaflet | Interactive map integration |
| Leaflet | Map functionality |
| Open-Meteo | Weather forecast data |
| OpenStreetMap | Map data and geographical information |
| Google Places API | Destination discovery |
| Gemini AI | AI-powered recommendations |
| Vitest | Automated testing |
| Testing Library | Component testing |

## Application Architecture

Travio follows a component-based architecture using React.

- **Components:** Reusable UI elements used throughout the application.
- **Pages:** Separate screens for destinations, bookings, journals, profiles, and other functionalities.
- **Routing:** React Router manages navigation and protected routes.
- **State Management:** Redux Toolkit and Context API handle application state.
- **Data Persistence:** Browser Local Storage maintains user-specific information such as bookings, wishlists, profiles, and journal entries.
- **Lazy Loading:** React Lazy helps optimize route loading and application performance.
- **Testing:** Vitest and Testing Library support automated testing.

## Data Persistence

The application uses browser Local Storage to persist important user information, including:

- User profiles.
- Booking records.
- Wishlist destinations.
- Personalized trip plans.
- Travel journal entries.

Data is organized separately for individual users to maintain personalized experiences.

## Installation and Setup

Follow these steps to run Travio locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- Visual Studio Code (recommended)

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Project Directory

```bash
cd Travio-FEE-Project
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal to access the application.

### 5. Build for Production

```bash
npm run build
```

### 6. Run Tests

```bash
npx vitest
```

## API Integrations

Travio uses external services to enhance the travel-planning experience:

- Open-Meteo for weather information.
- OpenStreetMap for geographical data.
- Google Places API for destination discovery.
- Gemini AI for intelligent travel recommendations.

**Note:** API keys and environment variables should be configured before using features that require external API access.

## Future Enhancements

- Integration with real payment gateways.
- Real-time booking and reservation APIs.
- More advanced AI-based itinerary generation.
- Enhanced travel recommendations.
- Additional languages and accessibility improvements.

## Conclusion

Travio aims to make travel planning simpler by combining destination discovery, transportation and accommodation booking, trip management, weather information, and travel memories in one platform.

It provides a centralized travel companion experience through a modern and responsive web application.
