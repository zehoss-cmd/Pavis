import {test,expect} from '@playwright/test';

test('choosing a new category clears an incompatible operation',async({page})=>{
 await page.goto('/audit-operation-picker');
 const category=page.locator('select[name=kind]'),operation=page.locator('select[name=operation]');
 await expect(operation).toHaveValue('patent.asset.created');
 await expect(operation.locator('option[value="product.update"]')).toHaveCount(0);
 await category.selectOption('product');
 await expect(operation).toHaveValue('');
 await expect(operation.locator('option[value="patent.asset.created"]')).toHaveCount(0);
 await operation.selectOption('product.update');
 await category.selectOption('');
 await expect(operation).toHaveValue('product.update');
 await expect(operation.locator('option[value="patent.asset.created"]')).toHaveCount(1);
});
