# Security Specification for Cattle Manager

## 1. Data Invariants
- A Cow record must have a `tagNumber`, `name`, `birthDate`, and `ownerId`.
- A Transaction must have a `type` (sale, purchase, salary), `amount`, `date`, and `ownerId`.
- User can only read and write their own records (where `ownerId == request.auth.uid`).
- `ownerId` is immutable after creation.
- `createdAt` is set to `request.time` on creation.
- `updatedAt` is updated to `request.time` on every update.

## 2. The Dirty Dozen Payloads

1. **Identity Theft (Cow)**: Create a cow with `ownerId` belonging to another user.
2. **Identity Theft (Transaction)**: Create a transaction with `ownerId` belonging to another user.
3. **Malicious Update (Cow)**: Update a cow's `ownerId` to hijack it.
4. **Invalid Type (Transaction)**: Set `type` to "profit" (invalid enum).
5. **Resource Exhaustion (Cow)**: Inject 1MB string into `tagNumber`.
6. **Timeline Hijack**: Manually setting `createdAt` to a future date.
7. **Unauthorized Read**: User A trying to list cows belonging to User B.
8. **Invalid Amount**: Negative amount for a sale (logic violation).
9. **Ghost Fields**: Adding `isAdmin: true` to a cow document.
10. **State Skipping**: (Not applicable here as there's no complex state machine, but maybe "future birth date").
11. **ID Poisoning**: Using a 1.5KB string as the document ID.
12. **PII Leak**: Accessing another user's farm settings.

## 3. Test Scenarios (Logical)
- `create` cow -> reject if `ownerId != request.auth.uid`
- `update` cow -> reject if `ownerId` changes
- `list` cows -> reject if query doesn't filter by `ownerId`
- `get` transaction -> reject if `data.ownerId != auth.uid`
