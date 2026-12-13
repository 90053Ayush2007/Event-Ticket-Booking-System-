export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'EventHub — Event Ticket Booking System API',
    version: '1.0.0',
    description:
      'RESTful API built with TypeScript, Express, SQLite (WAL), and Clean Architecture using strict Test-Driven Development.'
  },
  servers: [{ url: 'http://localhost:4000', description: 'Local Development Server' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  },
  paths: {
    '/api/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: { '200': { description: 'Service is healthy' } }
      }
    },
    '/api/auth/register': {
      post: {
        summary: 'Register a new user account',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Ayush Singh' },
                  email: { type: 'string', example: 'ayush@example.com' },
                  password: { type: 'string', example: 'Password123' }
                }
              }
            }
          }
        },
        responses: {
          '201': { description: 'User registered and JWT issued' },
          '409': { description: 'Email already exists' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        summary: 'Log in with email and password',
        tags: ['Auth'],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'user@eventhub.local' },
                  password: { type: 'string', example: 'User@123' }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Authenticated successfully' },
          '401': { description: 'Invalid credentials' }
        }
      }
    },
    '/api/auth/me': {
      get: {
        summary: 'Get authenticated user profile',
        tags: ['Auth'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Current user profile' } }
      }
    },
    '/api/events': {
      get: {
        summary: 'List all upcoming events',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Array of upcoming events' } }
      },
      post: {
        summary: 'Create a new event (Admin only)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        responses: {
          '201': { description: 'Event created' },
          '403': { description: 'Admin role required' },
          '409': { description: 'Duplicate event code' }
        }
      }
    },
    '/api/events/search': {
      get: {
        summary: 'Search upcoming events by name, venue, category, date range, or price range',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'name', in: 'query', schema: { type: 'string' } },
          { name: 'venue', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          {
            name: 'region',
            in: 'query',
            schema: { type: 'string', enum: ['all', 'india', 'outside_india'] }
          },
          { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'minPrice', in: 'query', schema: { type: 'number' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'availableOnly', in: 'query', schema: { type: 'boolean' } },
          {
            name: 'sort',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['date_asc', 'date_desc', 'price_asc', 'price_desc', 'seats_desc']
            }
          }
        ],
        responses: { '200': { description: 'Filtered events list' } }
      }
    },
    '/api/events/{id}': {
      get: {
        summary: 'Get event details by ID',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Event details' } }
      },
      put: {
        summary: 'Update an event (Admin only)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Event updated' } }
      },
      delete: {
        summary: 'Delete an event (Admin only)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Event deleted' } }
      }
    },
    '/api/events/{id}/add-seats': {
      post: {
        summary: 'Add seats to an event (Admin only)',
        tags: ['Events'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Seats incremented' } }
      }
    },
    '/api/events/{id}/book': {
      post: {
        summary: 'Book tickets for an event',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tickets'],
                properties: { tickets: { type: 'integer', minimum: 1, example: 2 } }
              }
            }
          }
        },
        responses: {
          '201': { description: 'Booking confirmed' },
          '400': { description: 'Invalid ticket count or past event' },
          '409': { description: 'Insufficient seats available' }
        }
      }
    },
    '/api/bookings/me': {
      get: {
        summary: 'View the logged-in user bookings',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'List of user bookings' } }
      }
    },
    '/api/bookings/{id}/cancel': {
      post: {
        summary: 'Cancel a booking (owner only, before event start)',
        tags: ['Bookings'],
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Booking cancelled and seats restored' },
          '403': { description: 'Not booking owner' },
          '409': { description: 'Already cancelled' }
        }
      }
    }
  }
};
