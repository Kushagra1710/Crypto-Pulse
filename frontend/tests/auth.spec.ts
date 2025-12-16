import { test, expect } from '@playwright/test';

test('create a dummy user account and verify login', async ({ page }) => {
  // Generate unique user data
  const timestamp = Date.now();
  const userData = {
    name: `Test User ${timestamp}`,
    email: `testuser${timestamp}@example.com`,
    password: 'password123',
    phone: '1234567890',
    address: '123 Test St, Test City',
    dob: '1990-01-01',
    gender: 'non-binary',
    nickname: `Tester${timestamp}`,
    profession: 'software-engineer',
    experience: 'intermediate',
    goal: 'learning'
  };

  // 1. Navigate to the app
  await page.goto('/');

  // 2. Switch to "Create an account" mode
  await page.click('text=Create an account');

  // 3. Fill Step 1: Account Setup
  await page.fill('#authName', userData.name);
  await page.fill('#authEmail', userData.email);
  await page.fill('#authPassword', userData.password);
  await page.click('button:has-text("Next")');

  // 4. Fill Step 2: Personal Information
  await page.fill('#authPhone', userData.phone);
  await page.fill('#authAddress', userData.address);
  await page.fill('#authDob', userData.dob);
  await page.selectOption('#authGender', userData.gender);
  await page.click('button:has-text("Next")');

  // 5. Fill Step 3: Personalization
  await page.fill('#authNickname', userData.nickname);
  await page.selectOption('#authProfession', userData.profession);
  await page.selectOption('#authExperience', userData.experience);
  await page.selectOption('#authGoal', userData.goal);
  
  // Click "Complete Registration"
  await page.click('button:has-text("Complete Registration")');

  // 6. Verify successful login
  // Wait for the header to appear with the user's nickname
  await expect(page.getByText(userData.nickname)).toBeVisible({ timeout: 10000 });
  
  // Verify navigation tabs are present (indicating we are in the main app)
  await expect(page.locator('.nav-tabs')).toBeVisible();
});
