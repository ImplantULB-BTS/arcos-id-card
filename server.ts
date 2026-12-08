import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  authenticateHrAdmin,
  extractBearerToken,
  getHrConfigurationState,
  requireHrAuth,
  setupFirstRunHrAdmin,
  verifySessionToken,
} from './src/server/auth.ts';
import { readEmployees, saveEmployees } from './src/server/store.ts';
import {
  computeHrMetrics,
  normalizeEmployeeId,
  validateEmployeeApplicationInput,
  validateNewEmployeeInput,
} from './src/utils/employeeLogic.ts';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '4mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public: Verify approved employee ID & return official HR Master record
  app.get('/api/employees/verify/:id', async (req, res) => {
    try {
      const targetId = normalizeEmployeeId(req.params.id || '');
      if (!targetId) {
        res.status(400).json({ error: 'Employee ID is required.' });
        return;
      }
      const employees = await readEmployees();
      const employee = employees.find((emp) => emp.id.toUpperCase() === targetId);
      if (!employee) {
        res.json({
          found: false,
          error: 'Employee ID not found in the HR-approved Master Database.',
        });
        return;
      }
      res.json({ found: true, employee });
    } catch (err) {
      console.error('Error verifying employee:', err);
      res.status(500).json({ error: 'Unable to verify Employee ID right now.' });
    }
  });

  // Public (for verified Master DB employee): Save & Issue CR80 ID Card
  app.post('/api/employees/:id/issue', async (req, res) => {
    try {
      const targetId = normalizeEmployeeId(req.params.id || '');
      const validation = validateEmployeeApplicationInput(req.body || {});
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const employees = await readEmployees();
      const idx = employees.findIndex((emp) => emp.id.toUpperCase() === targetId);
      if (idx === -1) {
        res.status(404).json({
          error: 'Employee ID not found in the HR-approved Master Database.',
        });
        return;
      }

      const existing = employees[idx];
      const updated = {
        ...existing,
        bloodGroup: validation.normalized.bloodGroup,
        gender:
          validation.normalized.gender !== undefined
            ? validation.normalized.gender
            : existing.gender,
        mobile: validation.normalized.mobile,
        emergency: validation.normalized.emergency,
        photoData:
          validation.normalized.photoData !== undefined
            ? validation.normalized.photoData
            : existing.photoData,
        cardGenerated: true,
        updatedAt: new Date().toISOString(),
      };

      employees[idx] = updated;
      await saveEmployees(employees);
      res.json({ employee: updated });
    } catch (err) {
      console.error('Error issuing ID card:', err);
      res.status(500).json({ error: 'Failed to issue official ID card.' });
    }
  });

  // HR Admin: Check configuration & current Bearer session state
  app.get('/api/hr/status', async (req, res) => {
    try {
      const configState = await getHrConfigurationState();
      const token = extractBearerToken(req);
      const session = token ? verifySessionToken(token) : null;
      res.json({
        configured: configState.configured,
        envConfigured: configState.envConfigured,
        authenticated: Boolean(session),
        adminEmail: session?.email,
      });
    } catch (err) {
      console.error('Error checking HR auth status:', err);
      res.status(500).json({ error: 'Failed to inspect HR authentication state.' });
    }
  });

  // HR Admin: One-time first-run setup when env secrets are not configured
  app.post('/api/hr/setup', async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const result = await setupFirstRunHrAdmin(email, password);
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.status(201).json({
        token: result.token,
        adminEmail: result.email,
      });
    } catch (err) {
      console.error('Error setting up HR admin:', err);
      res.status(500).json({ error: 'Failed to initialize HR Admin credentials.' });
    }
  });

  // HR Admin: Sign In
  app.post('/api/hr/login', async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const result = await authenticateHrAdmin(email, password);
      if (!result.ok) {
        res.status(401).json({ error: result.error });
        return;
      }
      res.json({
        token: result.token,
        adminEmail: result.email,
      });
    } catch (err) {
      console.error('Error logging in HR admin:', err);
      res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  // HR Admin Protected: List all approved employee records
  app.get('/api/hr/employees', requireHrAuth, async (_req, res) => {
    try {
      const employees = await readEmployees();
      res.json({
        employees,
        metrics: computeHrMetrics(employees),
      });
    } catch (err) {
      console.error('Error fetching employees:', err);
      res.status(500).json({ error: 'Failed to load Employee Master Database.' });
    }
  });

  // HR Admin Protected: Add new approved employee to Master DB
  app.post('/api/hr/employees', requireHrAuth, async (req, res) => {
    try {
      const validation = validateNewEmployeeInput(req.body || {});
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const employees = await readEmployees();
      if (employees.some((emp) => emp.id.toUpperCase() === validation.normalized.id)) {
        res.status(409).json({
          error: `Employee ID ${validation.normalized.id} already exists in the Master Database.`,
        });
        return;
      }

      const newEmployee = {
        ...validation.normalized,
        bloodGroup: 'O+' as const,
        mobile: '+91 98765 43210',
        emergency: '+91 91234 56789',
        cardGenerated: false,
        photoData: '',
        updatedAt: new Date().toISOString(),
      };

      const updatedList = [newEmployee, ...employees];
      await saveEmployees(updatedList);
      res.status(201).json({
        employee: newEmployee,
        employees: updatedList,
        metrics: computeHrMetrics(updatedList),
      });
    } catch (err) {
      console.error('Error adding employee:', err);
      res.status(500).json({ error: 'Failed to add employee to Master Database.' });
    }
  });

  // HR Admin Protected: Remove employee from Master DB
  app.delete('/api/hr/employees/:id', requireHrAuth, async (req, res) => {
    try {
      const targetId = normalizeEmployeeId(req.params.id || '');
      const employees = await readEmployees();
      const filtered = employees.filter((emp) => emp.id.toUpperCase() !== targetId);
      if (filtered.length === employees.length) {
        res.status(404).json({ error: 'Employee record not found.' });
        return;
      }
      await saveEmployees(filtered);
      res.json({
        employees: filtered,
        metrics: computeHrMetrics(filtered),
      });
    } catch (err) {
      console.error('Error deleting employee:', err);
      res.status(500).json({ error: 'Failed to remove employee record.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arcos Employee Identity Portal running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
