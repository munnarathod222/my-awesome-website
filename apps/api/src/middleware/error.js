import logger from '../utils/logger.js';
import { NodeEnv } from '../constants/common.js';
import { sendOpsAlert } from '../services/opsAlert.js';

const errorMiddleware = (err, req, res, next) => {
	logger.error(err.message, err.stack);

	if (res.headersSent) {
		return next(err);
	}

	const statusCode = err.status || err.statusCode || 500;
	if (statusCode >= 500) {
		sendOpsAlert({
			key: `http500:${req.method}:${req.path}`,
			level: 'error',
			title: `HTTP ${statusCode} on ${req.method} ${req.path}`,
			message: err.message || 'Unhandled server error',
			meta: { stackTop: String(err.stack || '').split('\n').slice(0, 3).join(' | ') },
		}).catch(() => {});
	}
	const message = statusCode === 500 ? 'Something went wrong!' : err.message;

	res.status(statusCode).json({
		message,
		...(process.env.NODE_ENV !== NodeEnv.Production && {
			error: {
				name: err.name,
				message: err.message,
				stack: err.stack,
			},
		}),
	});
};

export default errorMiddleware;
export { errorMiddleware };
