import test from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../../prisma.js";
import {
    creditWalletFromMomo,
    createMomoTopup,
    processMomoIpn,
    reconcilePendingOrders,
} from "../momo.topup.service.js";

async function resetTables() {
    await prisma.paymentWebhookEvent.deleteMany();
    await prisma.walletLedger.deleteMany();
    await prisma.paymentOrder.deleteMany();
    await prisma.walletAccount.deleteMany();
    await prisma.wallet.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.user.deleteMany();
}

async function createUser() {
    return prisma.user.create({
        data: {
            username: `user_${Date.now()}`,
            passwordHash: "hash",
            displayName: "Tester",
        },
    });
}

test("IPN success credits wallet once", async () => {
    await resetTables();
    const user = await createUser();

    await prisma.paymentOrder.create({
        data: {
            orderId: "ORDER_TEST_1",
            requestId: "REQ_TEST_1",
            userId: user.id,
            amount: 100000,
            provider: "MOMO",
            status: "PENDING",
        },
    });

    const payload = {
        orderId: "ORDER_TEST_1",
        resultCode: 0,
        amount: 100000,
        transId: 12345,
    };

    await processMomoIpn(payload);
    await processMomoIpn(payload);

    const account = await prisma.walletAccount.findUnique({ where: { userId: user.id } });
    const ledger = await prisma.walletLedger.findMany({ where: { userId: user.id } });

    assert.equal(account?.balance, 100000);
    assert.equal(ledger.length, 1);
});

test("IPN resultCode 9000 keeps order authorized", async () => {
    await resetTables();
    const user = await createUser();

    await prisma.paymentOrder.create({
        data: {
            orderId: "ORDER_TEST_2",
            requestId: "REQ_TEST_2",
            userId: user.id,
            amount: 50000,
            provider: "MOMO",
            status: "PENDING",
        },
    });

    await processMomoIpn({ orderId: "ORDER_TEST_2", resultCode: 9000, amount: 50000 });

    const order = await prisma.paymentOrder.findUnique({ where: { orderId: "ORDER_TEST_2" } });
    const ledger = await prisma.walletLedger.findMany({ where: { refId: "ORDER_TEST_2" } });

    assert.equal(order?.status, "AUTHORIZED");
    assert.equal(ledger.length, 0);
});

test("Amount mismatch does not credit", async () => {
    await resetTables();
    const user = await createUser();

    await prisma.paymentOrder.create({
        data: {
            orderId: "ORDER_TEST_3",
            requestId: "REQ_TEST_3",
            userId: user.id,
            amount: 70000,
            provider: "MOMO",
            status: "PENDING",
        },
    });

    await processMomoIpn({ orderId: "ORDER_TEST_3", resultCode: 0, amount: 80000, transId: 111 });

    const account = await prisma.walletAccount.findUnique({ where: { userId: user.id } });
    const ledger = await prisma.walletLedger.findMany({ where: { refId: "ORDER_TEST_3" } });

    assert.equal(account, null);
    assert.equal(ledger.length, 0);
});

test("Idempotent credit handles duplicate calls", async () => {
    await resetTables();
    const user = await createUser();

    await prisma.paymentOrder.create({
        data: {
            orderId: "ORDER_TEST_4",
            requestId: "REQ_TEST_4",
            userId: user.id,
            amount: 120000,
            provider: "MOMO",
            status: "PENDING",
        },
    });

    await creditWalletFromMomo("ORDER_TEST_4", "TX_1", 120000, { test: true });
    await creditWalletFromMomo("ORDER_TEST_4", "TX_1", 120000, { test: true });

    const account = await prisma.walletAccount.findUnique({ where: { userId: user.id } });
    const ledger = await prisma.walletLedger.findMany({ where: { userId: user.id } });

    assert.equal(account?.balance, 120000);
    assert.equal(ledger.length, 1);
});

// Test 5: Create order success
test("createMomoTopup creates PENDING order with valid amount", async () => {
    await resetTables();
    const user = await createUser();

    // This will fail at the MoMo API call in test (no real MoMo server),
    // but the order should be created first. We verify the order exists.
    try {
        await createMomoTopup(user.id, 50000);
    } catch {
        // Expected: MoMo API call fails in test env
    }

    const orders = await prisma.paymentOrder.findMany({ where: { userId: user.id } });
    assert.ok(orders.length >= 1, "Order should be created");
    assert.equal(orders[0].amount, 50000);
    assert.equal(orders[0].provider, "MOMO");
});

// Test 6: resultCode error => FAILED status
test("IPN with error resultCode sets FAILED", async () => {
    await resetTables();
    const user = await createUser();

    await prisma.paymentOrder.create({
        data: {
            orderId: "ORDER_TEST_FAIL",
            requestId: "REQ_TEST_FAIL",
            userId: user.id,
            amount: 30000,
            provider: "MOMO",
            status: "PENDING",
        },
    });

    await processMomoIpn({
        orderId: "ORDER_TEST_FAIL",
        resultCode: 1001,
        amount: 30000,
        transId: 99999,
        message: "Insufficient funds",
    });

    const order = await prisma.paymentOrder.findUnique({ where: { orderId: "ORDER_TEST_FAIL" } });
    const ledger = await prisma.walletLedger.findMany({ where: { refId: "ORDER_TEST_FAIL" } });

    assert.equal(order?.status, "FAILED");
    assert.equal(order?.failureCode, "1001");
    assert.equal(ledger.length, 0, "No wallet credit on failure");
});

// Test 7: Race condition - concurrent creditWalletFromMomo calls
test("Concurrent credit calls only credit once", async () => {
    await resetTables();
    const user = await createUser();

    await prisma.paymentOrder.create({
        data: {
            orderId: "ORDER_RACE",
            requestId: "REQ_RACE",
            userId: user.id,
            amount: 200000,
            provider: "MOMO",
            status: "PENDING",
        },
    });

    // Fire 3 concurrent credit attempts
    const results = await Promise.allSettled([
        creditWalletFromMomo("ORDER_RACE", "TX_RACE", 200000, {}),
        creditWalletFromMomo("ORDER_RACE", "TX_RACE", 200000, {}),
        creditWalletFromMomo("ORDER_RACE", "TX_RACE", 200000, {}),
    ]);

    // At least one should succeed, others either succeed idempotently or fail gracefully
    const successes = results.filter((r) => r.status === "fulfilled");
    assert.ok(successes.length >= 1, "At least one call should succeed");

    const account = await prisma.walletAccount.findUnique({ where: { userId: user.id } });
    const ledger = await prisma.walletLedger.findMany({ where: { userId: user.id } });

    assert.equal(account?.balance, 200000, "Balance should be credited exactly once");
    assert.equal(ledger.length, 1, "Only one ledger entry");
});

// Test 8: IPN with missing orderId is rejected
test("IPN without orderId returns INVALID", async () => {
    await resetTables();
    const result = await processMomoIpn({
        resultCode: 0,
        amount: 50000,
        transId: 77777,
    });

    assert.equal(result.status, "INVALID");
});

// Test 9: IPN for non-existent order returns NOT_FOUND
test("IPN for non-existent order returns NOT_FOUND", async () => {
    await resetTables();
    const result = await processMomoIpn({
        orderId: "ORDER_NONEXISTENT",
        resultCode: 0,
        amount: 50000,
        transId: 88888,
    });

    assert.equal(result.status, "NOT_FOUND");
});
