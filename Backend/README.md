# Student Exam Platform Backend

A secure and scalable backend API for the Student Exam Platform with authentication, user management, and exam features.

## Features

- 🔐 **Authentication & Authorization**
  - JWT-based authentication
  - Password hashing with bcrypt
  - Account lockout protection
  - Role-based access control (Student/Admin)

- 👤 **User Management**
  - User registration and login
  - Profile management
  - Password reset functionality
  - Email verification (ready for implementation)

- 🛡️ **Security Features**
  - Input validation and sanitization
  - Rate limiting
  - CORS protection
  - Helmet security headers
  - Account lockout after failed attempts

- 📊 **Database**
  - MongoDB with Mongoose ODM
  - Optimized queries with indexing
  - Data validation and sanitization

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   - Copy `config.env.example` to `config.env`
   - Update the environment variables:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/student_exam_db
   JWT_SECRET=your_jwt_secret_key_here_make_it_long_and_secure
   JWT_EXPIRE=7d
   NODE_ENV=development
   ```

4. **Start MongoDB**
   ```bash
   # Start MongoDB service
   mongod
   ```

5. **Run the application**
   ```bash
   # Development mode
   npm run dev

   # Production mode
   npm start
   ```

## API Endpoints

### Authentication

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| POST | `/api/auth/signup` | Register new user | Public |
| POST | `/api/auth/signin` | User login | Public |
| POST | `/api/auth/logout` | User logout | Private |
| GET | `/api/auth/me` | Get current user | Private |
| POST | `/api/auth/forgot-password` | Request password reset | Public |
| POST | `/api/auth/reset-password/:token` | Reset password | Public |
| PUT | `/api/auth/change-password` | Change password | Private |
| POST | `/api/auth/refresh` | Refresh token | Public |

### User Management

| Method | Endpoint | Description | Access |
|--------|----------|-------------|---------|
| GET | `/api/user/profile` | Get user profile | Private |
| PUT | `/api/user/profile` | Update user profile | Private |
| POST | `/api/user/profile-picture` | Upload profile picture | Private |
| DELETE | `/api/user/account` | Delete user account | Private |
| GET | `/api/user/all` | Get all users | Admin |
| GET | `/api/user/:id` | Get user by ID | Admin |
| PUT | `/api/user/:id` | Update user by ID | Admin |
| DELETE | `/api/user/:id` | Delete user by ID | Admin |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health status |

## Request/Response Examples

### User Registration
```bash
POST /api/auth/signup
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123",
  "phone": "1234567890",
  "gender": "male",
  "dateOfBirth": "1990-01-01"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "60f7b3b3b3b3b3b3b3b3b3b3",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "role": "student",
      "isEmailVerified": false,
      "createdAt": "2023-01-01T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### User Login
```bash
POST /api/auth/signin
Content-Type: application/json

{
  "email": "john.doe@example.com",
  "password": "SecurePass123"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "60f7b3b3b3b3b3b3b3b3b3b3",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "role": "student",
      "lastLogin": "2023-01-01T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## Error Handling

The API returns consistent error responses:

```json
{
  "status": "error",
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    }
  ]
}
```

## Security Features

### Password Requirements
- Minimum 6 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

### Account Protection
- Account locked after 5 failed login attempts
- Lock duration: 2 hours
- Automatic unlock after lock period

### Rate Limiting
- 100 requests per 15 minutes per IP
- Applied to all API routes

## Database Schema

### User Model
```javascript
{
  firstName: String (required, 2-50 chars),
  lastName: String (required, 2-50 chars),
  email: String (required, unique, lowercase),
  password: String (required, min 6 chars, hashed),
  phone: String (optional, 10 digits),
  dateOfBirth: Date (optional),
  gender: String (enum: male, female, other, prefer-not-to-say),
  profilePicture: String (optional),
  isEmailVerified: Boolean (default: false),
  isPhoneVerified: Boolean (default: false),
  role: String (enum: student, admin, default: student),
  isActive: Boolean (default: true),
  lastLogin: Date,
  loginAttempts: Number (default: 0),
  lockUntil: Date,
  resetPasswordToken: String,
  resetPasswordExpire: Date,
  emailVerificationToken: String,
  emailVerificationExpire: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Development

### Project Structure
```
Backend/
├── models/
│   └── User.js
├── routes/
│   ├── auth.js
│   └── user.js
├── middleware/
│   ├── auth.js
│   └── validation.js
├── utils/
│   └── jwt.js
├── server.js
├── package.json
├── config.env
└── README.md
```

### Adding New Features

1. **Create Model** (if needed)
   ```javascript
   // models/NewModel.js
   import mongoose from 'mongoose';
   
   const newModelSchema = new mongoose.Schema({
     // schema definition
   });
   
   export default mongoose.model('NewModel', newModelSchema);
   ```

2. **Create Routes**
   ```javascript
   // routes/newFeature.js
   import express from 'express';
   import { protect } from '../middleware/auth.js';
   
   const router = express.Router();
   
   router.get('/endpoint', protect, async (req, res) => {
     // route logic
   });
   
   export default router;
   ```

3. **Add to Server**
   ```javascript
   // server.js
   import newFeatureRoutes from './routes/newFeature.js';
   
   app.use('/api/new-feature', newFeatureRoutes);
   ```

## Production Deployment

### Environment Variables
```env
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database
JWT_SECRET=very_long_and_secure_secret_key
JWT_EXPIRE=7d
NODE_ENV=production
```

### Security Checklist
- [ ] Use strong JWT secret
- [ ] Enable HTTPS
- [ ] Set up proper CORS origins
- [ ] Configure rate limiting
- [ ] Set up monitoring and logging
- [ ] Regular security updates
- [ ] Database backups

## Testing

### Manual Testing
```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Test user registration
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Test","lastName":"User","email":"test@example.com","password":"TestPass123","confirmPassword":"TestPass123"}'

# Test user login
curl -X POST http://localhost:5000/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"TestPass123"}'
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string in config.env
   - Verify network connectivity

2. **JWT Token Issues**
   - Check JWT_SECRET in environment
   - Ensure token is being sent in Authorization header
   - Verify token expiration

3. **Validation Errors**
   - Check request body format
   - Ensure all required fields are present
   - Verify data types and formats

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the ISC License.

## Support

For support and questions, please contact the development team.
