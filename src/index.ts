
import express from 'express';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';
import authRoutes from './routes/authRoutes';
import blogRoutes from './routes/blogRoutes';
import { connectDB } from './config/database';
import morgan from 'morgan';
import cors from 'cors';

dotenv.config();

export const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Port provided by Render
const PORT = Number(process.env['PORT']) || 3000;

// Swagger documentation
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/blogs', blogRoutes);

// Start the server
if (require.main === module) {
    connectDB()
        .then(() => {
            app.listen(PORT, '0.0.0.0', () => {
                console.log(`Server running on port ${PORT}`);
            });
        })
        .catch((err) => {
            console.error('Database connection failed:', err);
            process.exit(1);
        });
}
