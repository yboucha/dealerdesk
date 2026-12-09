import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

const brandsModels = {
  Toyota: ['Corolla', 'Camry', 'RAV4', 'Yaris', 'Hilux'],
  BMW: ['3 Series', '5 Series', 'X3', 'X5'],
  Mercedes: ['C-Class', 'E-Class', 'GLA', 'GLC'],
  Audi: ['A3', 'A4', 'Q3', 'Q5'],
  Volkswagen: ['Golf', 'Passat', 'Tiguan', 'Polo'],
  Hyundai: ['Elantra', 'Tucson', 'Santa Fe', 'i20'],
  Kia: ['Sportage', 'Ceed', 'Sorento'],
  Dacia: ['Duster', 'Sandero', 'Logan'],
  Peugeot: ['208', '308', '3008'],
  Renault: ['Clio', 'Megane', 'Captur'],
};

const colors = ['White', 'Black', 'Silver', 'Gray', 'Blue', 'Red', 'Beige', 'Green'];
const cities = ['Casablanca', 'Rabat', 'Marrakech', 'Tangier', 'Fes', 'Agadir', 'Meknes', 'Oujda'];
const fuelTypes = ['GASOLINE', 'DIESEL', 'HYBRID', 'ELECTRIC'];
const transmissions = ['MANUAL', 'AUTOMATIC'];
const sources = ['WEBSITE', 'WALK_IN', 'REFERRAL', 'SOCIAL'];
const outcomes = ['TEST_DRIVE', 'SOLD', 'FINANCING', 'FOLLOW_UP', 'LOST'];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

async function main() {
  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log('Database already seeded, skipping.');
    return;
  }

  console.log('Seeding DealerDesk database...');
  const passwordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: { name: 'Alex Morgan', email: 'admin@dealerdesk.local', passwordHash, role: 'ADMIN', avatarUrl: null },
  });

  const employeeRoles = ['MANAGER', 'SALES', 'SALES', 'SALES', 'MANAGER'];
  const employees = [admin];
  for (let i = 0; i < 5; i++) {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    const user = await prisma.user.create({
      data: {
        name: `${first} ${last}`,
        email: faker.internet.email({ firstName: first, lastName: last, provider: 'dealerdesk.local' }).toLowerCase(),
        passwordHash,
        role: employeeRoles[i],
        avatarUrl: null,
      },
    });
    employees.push(user);
  }

  const suppliers = [];
  for (let i = 0; i < 15; i++) {
    const s = await prisma.supplier.create({
      data: {
        name: faker.company.name() + ' Motors',
        phone: faker.phone.number({ style: 'international' }),
        email: faker.internet.email().toLowerCase(),
        city: pick(cities),
      },
    });
    suppliers.push(s);
  }

  const cars = [];
  const brandKeys = Object.keys(brandsModels);
  for (let i = 0; i < 120; i++) {
    const brand = pick(brandKeys);
    const model = pick(brandsModels[brand]);
    const year = randInt(2016, 2025);
    const purchasePrice = randInt(80000, 450000);
    const margin = randInt(8000, 45000);
    const salePrice = purchasePrice + margin;
    const createdAt = faker.date.between({ from: '2024-01-01T00:00:00.000Z', to: '2026-05-15T00:00:00.000Z' });
    // status distribution: ~55% available, 15% reserved, 30% sold
    const roll = Math.random();
    const status = roll < 0.3 ? 'SOLD' : roll < 0.45 ? 'RESERVED' : 'AVAILABLE';
    const soldAt = status === 'SOLD' ? new Date(createdAt.getTime() + randInt(5, 90) * 24 * 60 * 60 * 1000) : null;
    const car = await prisma.car.create({
      data: {
        brand,
        model,
        year,
        mileage: randInt(5000, 180000),
        color: pick(colors),
        fuelType: pick(fuelTypes),
        transmission: pick(transmissions),
        vin: faker.vehicle.vin(),
        purchasePrice,
        salePrice,
        status,
        images: [],
        supplierId: pick(suppliers).id,
        createdAt,
        soldAt,
      },
    });
    cars.push(car);
  }

  const customers = [];
  for (let i = 0; i < 200; i++) {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    const c = await prisma.customer.create({
      data: {
        fullName: `${first} ${last}`,
        phone: faker.phone.number({ style: 'international' }),
        email: Math.random() > 0.15 ? faker.internet.email({ firstName: first, lastName: last }).toLowerCase() : null,
        city: pick(cities),
        notes: Math.random() > 0.7 ? faker.lorem.sentence() : null,
        source: pick(sources),
        createdAt: faker.date.between({ from: '2024-06-01T00:00:00.000Z', to: '2026-06-01T00:00:00.000Z' }),
      },
    });
    customers.push(c);
  }

  // Purchases for all cars
  for (const car of cars) {
    await prisma.purchase.create({
      data: {
        supplierId: car.supplierId || pick(suppliers).id,
        carId: car.id,
        cost: car.purchasePrice,
        date: new Date(car.createdAt.getTime() - randInt(1, 20) * 24 * 60 * 60 * 1000),
      },
    });
  }

  // Sales for sold cars (80 over 12 months)
  const soldCars = cars.filter((c) => c.status === 'SOLD').slice(0, 80);
  const salesEmployees = employees.filter((e) => e.role === 'SALES' || e.role === 'MANAGER');
  for (const car of soldCars) {
    const customer = pick(customers);
    const employee = pick(salesEmployees);
    const saleDate = car.soldAt || faker.date.between({ from: '2025-06-01T00:00:00.000Z', to: '2026-06-09T00:00:00.000Z' });
    await prisma.sale.create({
      data: {
        carId: car.id,
        customerId: customer.id,
        employeeId: employee.id,
        price: car.salePrice + randInt(-5000, 5000),
        paymentMethod: pick(['CASH', 'FINANCING', 'TRANSFER']),
        status: 'COMPLETED',
        date: saleDate,
      },
    });
  }

  // some pending/cancelled sales on reserved/available cars
  const reservedCars = cars.filter((c) => c.status === 'RESERVED').slice(0, 8);
  for (const car of reservedCars) {
    await prisma.sale.create({
      data: {
        carId: car.id,
        customerId: pick(customers).id,
        employeeId: pick(salesEmployees).id,
        price: car.salePrice,
        paymentMethod: pick(['CASH', 'FINANCING', 'TRANSFER']),
        status: 'PENDING',
        date: faker.date.between({ from: '2026-05-01T00:00:00.000Z', to: '2026-06-09T00:00:00.000Z' }),
      },
    });
  }

  // 60 appointments, some upcoming
  const apptTypes = ['TEST_DRIVE', 'VISIT', 'DELIVERY'];
  const apptStatuses = ['SCHEDULED', 'DONE', 'CANCELLED'];
  for (let i = 0; i < 60; i++) {
    const isUpcoming = i < 20;
    const date = isUpcoming
      ? faker.date.between({ from: '2026-06-09T08:00:00.000Z', to: '2026-06-25T18:00:00.000Z' })
      : faker.date.between({ from: '2026-04-01T08:00:00.000Z', to: '2026-06-08T18:00:00.000Z' });
    const car = pick(cars.filter((c) => c.status !== 'SOLD')) || pick(cars);
    await prisma.appointment.create({
      data: {
        customerId: pick(customers).id,
        carId: car.id,
        employeeId: pick(employees).id,
        type: pick(apptTypes),
        date,
        status: isUpcoming ? 'SCHEDULED' : pick(apptStatuses),
      },
    });
  }

  // 300 leads
  for (let i = 0; i < 300; i++) {
    const source = pick(sources);
    // bias outcomes a bit for nicer sankey
    let outcome = pick(outcomes);
    const r = Math.random();
    if (source === 'WEBSITE') outcome = r < 0.25 ? 'TEST_DRIVE' : r < 0.4 ? 'FOLLOW_UP' : r < 0.55 ? 'SOLD' : r < 0.75 ? 'LOST' : 'FINANCING';
    if (source === 'WALK_IN') outcome = r < 0.3 ? 'TEST_DRIVE' : r < 0.55 ? 'SOLD' : r < 0.7 ? 'FINANCING' : r < 0.85 ? 'FOLLOW_UP' : 'LOST';
    if (source === 'REFERRAL') outcome = r < 0.35 ? 'SOLD' : r < 0.55 ? 'TEST_DRIVE' : r < 0.75 ? 'FINANCING' : r < 0.9 ? 'FOLLOW_UP' : 'LOST';
    if (source === 'SOCIAL') outcome = r < 0.2 ? 'TEST_DRIVE' : r < 0.35 ? 'SOLD' : r < 0.55 ? 'FOLLOW_UP' : r < 0.75 ? 'LOST' : 'FINANCING';
    await prisma.lead.create({
      data: {
        customerId: Math.random() > 0.3 ? pick(customers).id : null,
        source,
        outcome,
        createdAt: faker.date.between({ from: '2025-10-01T00:00:00.000Z', to: '2026-06-09T00:00:00.000Z' }),
      },
    });
  }

  console.log('Seed complete.');
  console.log('Login: admin@dealerdesk.local / admin123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
