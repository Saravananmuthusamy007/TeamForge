const { z } = require('zod');

const createProjectSchema = z.object({
  body: z.object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(200),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    category: z.enum(['Academic', 'Hackathon', 'Research', 'Internship'], {
      errorMap: () => ({ message: 'Category must be Academic, Hackathon, Research, or Internship' }),
    }),
    required_team_size: z.number().int().min(1, 'Required team size must be at least 1').max(20),
    skills: z.array(z.string()).min(1, 'At least one required skill must be specified'),
    repo_url: z.string().url('Invalid repository URL').optional().or(z.literal('')),
  }),
});

const updateProjectSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200).optional(),
    description: z.string().min(10).optional(),
    category: z.enum(['Academic', 'Hackathon', 'Research', 'Internship']).optional(),
    required_team_size: z.number().int().min(1).max(20).optional(),
    status: z.enum(['open', 'in_progress', 'completed']).optional(),
    skills: z.array(z.string()).optional(),
    repo_url: z.string().url().optional().or(z.literal('')),
  }),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
};
