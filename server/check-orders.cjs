const { PrismaClient } = require('../node_modules/.prisma/client');
const prisma = new PrismaClient();

(async () => {
    try {
        const orders = await prisma.paymentOrder.findMany({
            orderBy: { createdAt: 'desc' },
            take: 5
        });

        console.log('\n=== RECENT PAYMENT ORDERS ===\n');
        if (orders.length === 0) {
            console.log('❌ Chưa có order nào. Hãy test tạo QR trên web UI: http://localhost:5174/wallet\n');
        } else {
            orders.forEach(o => {
                console.log(`Order: ${o.orderId}`);
                console.log(`  Amount: ${o.amount.toLocaleString('vi-VN')} VNĐ`);
                console.log(`  Status: ${o.status}`);
                console.log(`  Created: ${o.createdAt}`);
                console.log('');
            });
        }

        await prisma.$disconnect();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
})();
