# Good and bad tests

## Test the result, through the public interface

```typescript
// GOOD: the result that a caller sees. It survives a refactor.
test('user can checkout with valid cart', async () => {
	const cart = createCart();
	cart.add(product);
	const result = await checkout(cart, paymentMethod);
	expect(result.status).toBe('confirmed');
});

// BAD: mocks our own module and checks how it was called
test('checkout calls paymentService.process', async () => {
	const process = vi.spyOn(paymentService, 'process');
	await checkout(cart, paymentMethod);
	expect(process).toHaveBeenCalledWith(cart.total);
});
```

## Verify through the interface, not around it

```typescript
// GOOD
test('createUser makes user retrievable', async () => {
	const user = await createUser({ name: 'Alice' });
	const retrieved = await getUser(user.id);
	expect(retrieved.name).toBe('Alice');
});

// BAD: reads the database directly
test('createUser saves to database', async () => {
	await createUser({ name: 'Alice' });
	const row = await db.query('SELECT * FROM users WHERE name = ?', ['Alice']);
	expect(row).toBeDefined();
});
```

## Write the expected value as a literal

```typescript
// GOOD: the answer is known without the code
expect(calculateTotal([{ price: 10 }, { price: 5 }])).toBe(15);

// BAD: works out the answer as the code does, so both can be wrong together
const expected = items.reduce((sum, item) => sum + item.price, 0);
expect(calculateTotal(items)).toBe(expected);
```

## Pass the clock and the network in

```typescript
// GOOD: the code takes them as options, so the test needs no module mock
const session = createSession({ now: () => new Date('2030-01-01T12:00:00Z'), fetch: fakeFetch });
expect(session.expiresAt).toEqual(new Date('2030-01-01T13:00:00Z'));

// BAD: replaces a whole module, and breaks when the import path changes
vi.mock('./clock', () => ({ now: () => new Date('2030-01-01T12:00:00Z') }));
```
