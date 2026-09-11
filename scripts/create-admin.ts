import { createInterface } from 'node:readline/promises';

import mongoose from 'mongoose';

import { loadEnv } from './env';

type Credentials = { name: string; email: string; password: string };

/**
 * Prompts when run from a terminal; reads environment variables otherwise.
 *
 * The non-interactive path exists because the production admin is usually
 * created from a deploy shell or a one-off task where nothing is attached to
 * stdin, and a script that hangs waiting for a prompt there is worse than one
 * that says what it needs.
 */
async function collect(): Promise<Credentials> {
  const fromEnv = {
    name: process.env.ADMIN_NAME,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  };

  if (fromEnv.name && fromEnv.email && fromEnv.password) {
    return { name: fromEnv.name, email: fromEnv.email, password: fromEnv.password };
  }

  if (!process.stdin.isTTY) {
    throw new Error(
      'No terminal attached. Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD, or run this from an interactive shell.'
    );
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    console.log('\nCreate an admin for Kavi Thuraiyur Crackers\n');
    return {
      name: await rl.question('Name: '),
      email: await rl.question('Email: '),
      password: await rl.question('Password (min 12 chars, upper, lower, number): '),
    };
  } finally {
    rl.close();
  }
}

async function confirmReset(email: string): Promise<boolean> {
  // An unattended run is explicit about what it wants, so a reset needs no
  // second confirmation there.
  if (!process.stdin.isTTY) return true;

  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    const answer = await rl.question(`\n${email} already exists. Reset its password? (y/N) `);
    return answer.trim().toLowerCase() === 'y';
  } finally {
    rl.close();
  }
}

/**
 * The only way an admin account comes into existence. There is deliberately no
 * sign-up page anywhere in the application, so creating one requires database
 * credentials. Point at production by exporting its MONGODB_URI first.
 */
async function main() {
  loadEnv();

  const { connectToDatabase } = await import('../src/lib/db/mongoose');
  const { Admin } = await import('../src/lib/models/Admin');
  const { hashPassword } = await import('../src/lib/auth/password');
  const { newPasswordSchema } = await import('../src/lib/validation/auth.schema');

  try {
    await connectToDatabase();

    const raw = await collect();
    const name = raw.name.trim();
    const email = raw.email.trim().toLowerCase();
    const password = raw.password.trim();

    if (!name || !email) {
      throw new Error('Name and email are both required.');
    }

    const checked = newPasswordSchema.safeParse(password);
    if (!checked.success) {
      throw new Error(checked.error.issues.map((issue) => issue.message).join('\n'));
    }

    const passwordHash = await hashPassword(password);

    if (await Admin.exists({ email })) {
      if (!(await confirmReset(email))) {
        console.log('\nNothing changed.\n');
        return;
      }

      await Admin.updateOne({ email }, { $set: { name, passwordHash, isActive: true } });
      console.log(`\nPassword reset for ${email}.\n`);
      return;
    }

    await Admin.create({ name, email, passwordHash, isActive: true });
    console.log(`\nAdmin created. Sign in at /admin/login as ${email}.\n`);
  } finally {
    await mongoose.disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(`\n${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
