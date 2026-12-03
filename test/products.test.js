const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { connectMongo, closeMongo } = require('../src/models');
const { createApp } = require('../src/index');

describe('Display Products, Plan Limits & Ticket-Scoped Customer Visibility (MongoDB)', () => {
  let app;
  let server;
  let baseUrl;

  let shopAToken = '';
  let shopBToken = '';
  let shopAProduct1Id = '';
  let shopATicketId = '';
  let custAToken = '';
  let custBToken = '';
  let custNoTicketsToken = '';

  const sampleDataImg = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  before(async () => {
    const testUri = `mongodb://127.0.0.1:27017/fixflow_test_products_${Date.now()}`;
    await connectMongo(testUri);
    app = createApp();

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://localhost:${server.address().port}`;
        resolve();
      });
    });

    // Register Shop A (starts on Free)
    const resA = await fetch(`${baseUrl}/api/auth/register-owner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Shop A Owner',
        email: 'ownera@products.com',
        password: 'password123',
        shopName: 'Alpha Phone Care',
        shopPhone: '9800000011'
      })
    });
    shopAToken = (await resA.json()).token;

    // Register Shop B (starts on Free)
    const resB = await fetch(`${baseUrl}/api/auth/register-owner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Shop B Owner',
        email: 'ownerb@products.com',
        password: 'password123',
        shopName: 'Beta Laptop Hub',
        shopPhone: '9800000022'
      })
    });
    shopBToken = (await resB.json()).token;
  });

  after(async () => {
    if (server) server.close();
    try {
      await mongoose.connection.dropDatabase();
    } catch (e) {}
    await closeMongo();
  });

  test('Free plan keeps Sell Products locked (403) while reporting locked state on GET /api/products', async () => {
    const listRes = await fetch(`${baseUrl}/api/products`, {
      headers: { Authorization: `Bearer ${shopAToken}` }
    });
    const listData = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listData.isLocked, true);
    assert.equal(listData.maxProducts, 0);

    const createRes = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({
        name: '25W USB-C Charger',
        price: 799,
        imageUrl: sampleDataImg
      })
    });
    const createData = await createRes.json();
    assert.equal(createRes.status, 403);
    assert.equal(createData.code, 'PLAN_FEATURE_LOCKED');
  });

  test('Starter plan allows 5 products, Pro unlocks 25, and Business unlocks 50', async () => {
    // Upgrade Shop A to Starter (max 5)
    const upStarter = await fetch(`${baseUrl}/api/subscription/change-plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({ planId: 'starter' })
    });
    assert.equal(upStarter.status, 200);

    for (let i = 1; i <= 5; i++) {
      const res = await fetch(`${baseUrl}/api/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${shopAToken}`
        },
        body: JSON.stringify({
          name: `Accessory Item ${i}`,
          price: 100 * i,
          imageUrl: i === 2 ? 'https://example.com/glass.jpg' : sampleDataImg
        })
      });
      const data = await res.json();
      assert.equal(res.status, 201);
      if (i === 1) shopAProduct1Id = data.product.id;
    }

    // 6th product on Starter is blocked
    const res6 = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({
        name: 'Overflow Item 6',
        price: 999,
        imageUrl: sampleDataImg
      })
    });
    const data6 = await res6.json();
    assert.equal(res6.status, 403);
    assert.equal(data6.code, 'PLAN_LIMIT_EXCEEDED');

    // Upgrade Shop A to Pro -> allowance becomes 25 (20+) and 6th product succeeds
    const upPro = await fetch(`${baseUrl}/api/subscription/change-plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({ planId: 'pro' })
    });
    assert.equal(upPro.status, 200);

    const proList = await (await fetch(`${baseUrl}/api/products`, {
      headers: { Authorization: `Bearer ${shopAToken}` }
    })).json();
    assert.equal(proList.isLocked, false);
    assert.equal(proList.maxProducts, 25);

    const res6OnPro = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({
        name: 'Pro Item 6',
        price: 999,
        imageUrl: sampleDataImg
      })
    });
    assert.equal(res6OnPro.status, 201);

    // Upgrade Shop A to Business -> allowance becomes 50
    await fetch(`${baseUrl}/api/subscription/change-plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({ planId: 'business' })
    });
    const bizList = await (await fetch(`${baseUrl}/api/products`, {
      headers: { Authorization: `Bearer ${shopAToken}` }
    })).json();
    assert.equal(bizList.maxProducts, 50);
  });

  test('Shop can update/delete own products and Shop B cannot touch Shop A products', async () => {
    // Shop B tries to edit Shop A product -> 404
    const crossEdit = await fetch(`${baseUrl}/api/products/${shopAProduct1Id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopBToken}`
      },
      body: JSON.stringify({ price: 1 })
    });
    assert.equal(crossEdit.status, 404);

    // Shop A edits its product
    const editRes = await fetch(`${baseUrl}/api/products/${shopAProduct1Id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({ price: 899, name: '25W Original Fast Charger' })
    });
    const editData = await editRes.json();
    assert.equal(editRes.status, 200);
    assert.equal(editData.product.price, 899);
    assert.equal(editData.product.name, '25W Original Fast Charger');

    // Upgrade Shop B to Starter and add its own display product
    await fetch(`${baseUrl}/api/subscription/change-plan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopBToken}`
      },
      body: JSON.stringify({ planId: 'starter' })
    });
    const resBProd = await fetch(`${baseUrl}/api/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopBToken}`
      },
      body: JSON.stringify({
        name: 'Laptop Cooling Pad',
        price: 1200,
        imageUrl: sampleDataImg
      })
    });
    assert.equal(resBProd.status, 201);
  });

  test('Customers only see products from repair shops where they have repair tickets', async () => {
    // Customer A gets a repair ticket at Shop A
    const tkARes = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopAToken}`
      },
      body: JSON.stringify({
        customerPhone: '9591560000',
        customerName: 'Ticketed Customer A',
        brand: 'Samsung',
        model: 'S24',
        estimatedCost: 1500
      })
    });
    const tkAData = await tkARes.json();
    assert.equal(tkARes.status, 201);
    shopATicketId = tkAData.ticket.id;

    // Customer B gets a repair ticket at Shop B only
    const tkBRes = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${shopBToken}`
      },
      body: JSON.stringify({
        customerPhone: '9591561111',
        customerName: 'Ticketed Customer B',
        brand: 'HP',
        model: 'Pavilion',
        estimatedCost: 2500
      })
    });
    assert.equal(tkBRes.status, 201);

    // Register & log in Customer A, Customer B, and Customer C (no tickets anywhere)
    custAToken = (await (await fetch(`${baseUrl}/api/track/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9591560000', password: 'password123', name: 'Customer A' })
    })).json()).token;

    custBToken = (await (await fetch(`${baseUrl}/api/track/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9591561111', password: 'password123', name: 'Customer B' })
    })).json()).token;

    custNoTicketsToken = (await (await fetch(`${baseUrl}/api/track/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9591562222', password: 'password123', name: 'No Ticket Customer' })
    })).json()).token;

    // Customer A sees ONLY Shop A's 6 products (NOT Shop B's Laptop Cooling Pad)
    const prodA = await (await fetch(`${baseUrl}/api/track/products`, {
      headers: { Authorization: `Bearer ${custAToken}` }
    })).json();
    assert.equal(prodA.products.length, 6);
    assert.ok(prodA.products.every((p) => p.shop_name === 'Alpha Phone Care'));

    // Customer B sees ONLY Shop B's 1 product (NOT Shop A's products)
    const prodB = await (await fetch(`${baseUrl}/api/track/products`, {
      headers: { Authorization: `Bearer ${custBToken}` }
    })).json();
    assert.equal(prodB.products.length, 1);
    assert.equal(prodB.products[0].shop_name, 'Beta Laptop Hub');
    assert.equal(prodB.products[0].name, 'Laptop Cooling Pad');

    // Customer with NO repair tickets sees ZERO products
    const prodNone = await (await fetch(`${baseUrl}/api/track/products`, {
      headers: { Authorization: `Bearer ${custNoTicketsToken}` }
    })).json();
    assert.equal(prodNone.products.length, 0);

    // If Customer A deletes their only ticket at Shop A, Shop A's products disappear for Customer A
    const delRes = await fetch(`${baseUrl}/api/track/tickets/${shopATicketId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${custAToken}` }
    });
    assert.equal(delRes.status, 200);

    const prodAAfterDelete = await (await fetch(`${baseUrl}/api/track/products`, {
      headers: { Authorization: `Bearer ${custAToken}` }
    })).json();
    assert.equal(prodAAfterDelete.products.length, 0);
  });
});
