const { z } = require('zod');

const createTaskSchema = z.object({
  body: z.object({
    project_id: z.number().int(),
    title: z.string().min(2, 'Task title must be at least 2 characters').max(200),
    description: z.string().optional().or(z.literal('')),
    priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
    status: z.enum(['To Do', 'In Progress', 'Completed']).default('To Do'),
    assigned_to: z.number().int().nullable().optional(),
    due_date: z.string().optional().nullable(),
  }),
});

const updateTaskSchema = z.object({
  body: z.object({
    title: z.string().min(2).max(200).optional(),
    description: z.string().optional().nullable(),
    priority: z.enum(['Low', 'Medium', 'High']).optional(),
    status: z.enum(['To Do', 'In Progress', 'Completed']).optional(),
    assigned_to: z.number().int().nullable().optional(),
    due_date: z.string().optional().nullable(),
  }),
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
};
