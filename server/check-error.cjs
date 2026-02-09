const { PrismaClient } = require('../node_modules/.prisma/client');
const prisma = new PrismaClient();

(async () => {
    try {
        const orders = await prisma.paymentOrder.findMany({
            where: { status: 'FAILED' },
            orderBy: { createdAt: 'desc' },
            take: 1
        });

        if (orders.length > 0) {
            const order = orders[0];
            console.log('\n=== CHI TIẾT ORDER FAILED ===\n');
            console.log('Order ID:', order.orderId);
            console.log('Amount:', order.amount);
            console.log('Status:', order.status);
            console.log('Failure Code:', order.failureCode);
            console.log('Failure Message:', order.failureMessage);
            console.log('\nRaw Create Response:');
            console.log(order.rawCreateResponse || 'null');
            console.log('');
        }

        await prisma.$disconnect();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
})();
