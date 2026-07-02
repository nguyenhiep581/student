import swaggerJsdoc from 'swagger-jsdoc';

/** OpenAPI spec generated from JSDoc-style annotations + this metadata. */
const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Student Management System API',
      version: '1.0.0',
      description:
        'RESTful API for a Student Management System: students, teachers, courses, enrollments, grades, departments, RBAC auth.',
    },
    servers: [
      { url: '/api', description: 'Relative API base (proxied by frontend in dev)' },
      { url: 'http://localhost:4000/api', description: 'Local backend' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
