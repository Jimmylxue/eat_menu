import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dateInAppTimeZone } from '../src/common/dates.js';

describe.sequential('家味 API 核心流程', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let agentA: ReturnType<typeof request.agent>;
  let agentB: ReturnType<typeof request.agent>;
  let agentC: ReturnType<typeof request.agent>;
  let adminAgent: ReturnType<typeof request.agent>;

  let familyId = '';
  let inviteCode = '';
  let ingredientId = '';
  let dishId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DB_NAME = 'eatmenu_test';
    process.env.DB_SYNCHRONIZE = 'true';
    process.env.DB_SSL = 'true';
    process.env.COOKIE_SECURE = 'false';
    process.env.SESSION_SECRET = 'eatmenu-test-secret';
    process.env.ADMIN_USERNAME = 'e2e_admin';
    process.env.ADMIN_PASSWORD = 'e2e_admin_pass';
    process.env.CERTS_PROBE_DOMAINS = '';
    process.env.ZHIPU_API_KEY = '';
    process.env.ZHIPU_VISION_MODEL = 'glm-4v-flash';
    process.env.SESSION_RENEW_AFTER_HOURS = '0';

    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.init();

    const dataSource = app.get(DataSource);
    if (dataSource.options.database !== 'eatmenu_test') {
      await app.close();
      throw new Error(
        `端到端测试必须使用 eatmenu_test 数据库，当前是 ${String(dataSource.options.database)}`,
      );
    }

    await dataSource.dropDatabase();
    await dataSource.synchronize();

    server = app.getHttpServer();
    agentA = request.agent(server);
    agentB = request.agent(server);
    agentC = request.agent(server);
    adminAgent = request.agent(server);
  });

  afterAll(async () => {
    if (app) {
      const dataSource = app.get(DataSource);
      if (
        dataSource.isInitialized &&
        dataSource.options.database === 'eatmenu_test'
      ) {
        await dataSource.dropDatabase().catch(() => undefined);
      }
      await app.close();
    }
  });

  it('未登录访问家庭接口会被拒绝', async () => {
    await request(server).get('/api/home').expect(401);
  });

  it('可以注册并创建家庭', async () => {
    const registered = await agentA
      .post('/api/auth/register')
      .send({
        username: 'e2e_owner',
        password: 'family123',
        nickname: '阿明',
        avatarColor: '#C9553F',
      })
      .expect(201);
    expect(registered.body.user.username).toBe('e2e_owner');
    expect(registered.body.family).toBeNull();

    const family = await agentA
      .post('/api/families')
      .send({ name: 'E2E 测试家庭' })
      .expect(201);

    familyId = family.body.id;
    inviteCode = family.body.inviteCode;
    expect(family.body.members).toHaveLength(1);
    expect(family.body.members[0].role).toBe('OWNER');
  });

  it('登录态在使用中自动续期（滑动 30 天）', async () => {
    const response = await agentA.get('/api/auth/me').expect(200);
    const setCookie = response.headers['set-cookie'];
    const cookieText = Array.isArray(setCookie)
      ? setCookie.join(';')
      : String(setCookie ?? '');
    expect(cookieText).toContain('eatmenu_session=');
    expect(cookieText).toContain('Max-Age=2592000');
  });

  it('可以维护食材并创建带食材的菜品', async () => {
    const ingredient = await agentA
      .post('/api/ingredients')
      .send({
        name: '五花肉',
        category: 'MEAT',
        defaultUnit: '克',
      })
      .expect(201);
    ingredientId = ingredient.body.id;

    const dish = await agentA
      .post('/api/dishes')
      .field('name', '红烧肉')
      .field('category', 'MEAT')
      .field('description', '肥而不腻，家里最下饭的一道菜')
      .field('tags', JSON.stringify(['下饭', '硬菜']))
      .field(
        'ingredients',
        JSON.stringify([
          {
            ingredientId,
            quantity: 500,
            unit: '克',
            note: '切块',
          },
        ]),
      )
      .expect(201);

    dishId = dish.body.id;
    expect(dish.body.name).toBe('红烧肉');
    expect(dish.body.tags).toEqual(['下饭', '硬菜']);
    expect(dish.body.createdBy.nickname).toBe('阿明');
    expect(dish.body.dishIngredients).toHaveLength(1);
    expect(dish.body.dishIngredients[0].name).toBe('五花肉');
    expect(dish.body.cookedCount).toBe(0);
  });

  it('识图服务未配置时优雅报错，批量添加会跳过已存在的食材', async () => {
    await agentA
      .post('/api/ingredients/recognize')
      .attach('photo', Buffer.from('fake-image'), 'test.jpg')
      .expect(503);

    await agentA
      .post('/api/dishes/recognize')
      .attach('photo', Buffer.from('fake-image'), 'test.jpg')
      .expect(503);

    const batch = await agentA
      .post('/api/ingredients/batch')
      .send({
        items: [{ name: '五花肉' }, { name: '识图酱', category: 'CONDIMENT' }],
      })
      .expect(201);
    expect(batch.body.created).toHaveLength(1);
    expect(batch.body.created[0].name).toBe('识图酱');
    expect(batch.body.skipped).toEqual(['五花肉']);
  });

  it('食材可以标进买菜单，买完后手动结单进记录', async () => {
    const added = await agentA
      .post('/api/shopping/items')
      .send({ ingredientId, buyNote: '买 2 斤' })
      .expect(201);
    expect(added.body.status).toBe('OPEN');
    expect(added.body.items).toHaveLength(1);
    expect(added.body.items[0].name).toBe('五花肉');
    expect(added.body.items[0].status).toBe('PENDING');
    expect(added.body.items[0].buyNote).toBe('买 2 斤');
    expect(added.body.items[0].addedBy.nickname).toBe('阿明');
    const itemId = added.body.items[0].id;

    const current = await agentA.get('/api/shopping/current').expect(200);
    expect(current.body.list.items).toHaveLength(1);

    const home = await agentA.get('/api/home').expect(200);
    expect(home.body.shoppingItems).toHaveLength(1);
    expect(home.body.shoppingItems[0].name).toBe('五花肉');
    expect(home.body.shoppingItems[0].buyNote).toBe('买 2 斤');

    const ingredients = await agentA.get('/api/ingredients').expect(200);
    const meat = ingredients.body.find(
      (row: { id: string }) => row.id === ingredientId,
    );
    expect(meat.needsBuy).toBe(true);
    expect(meat.pendingShoppingItemId).toBe(itemId);

    const bought = await agentA
      .patch(`/api/shopping/items/${itemId}`)
      .send({ status: 'BOUGHT' })
      .expect(200);
    expect(bought.body.items[0].status).toBe('BOUGHT');
    expect(bought.body.items[0].boughtBy.nickname).toBe('阿明');

    await agentA.post('/api/shopping/complete').expect(204);

    const currentAfter = await agentA
      .get('/api/shopping/current')
      .expect(200);
    expect(currentAfter.body.list).toBeNull();

    const history = await agentA.get('/api/shopping/history').expect(200);
    expect(history.body).toHaveLength(1);
    expect(history.body[0].items).toHaveLength(1);
    expect(history.body[0].items[0].status).toBe('BOUGHT');
    expect(history.body[0].completedBy.nickname).toBe('阿明');
    expect(history.body[0].completedAt).toBeTruthy();

    const homeAfter = await agentA.get('/api/home').expect(200);
    expect(homeAfter.body.shoppingItems).toHaveLength(0);

    const ingredientsAfter = await agentA
      .get('/api/ingredients')
      .expect(200);
    const meatAfter = ingredientsAfter.body.find(
      (row: { id: string }) => row.id === ingredientId,
    );
    expect(meatAfter.needsBuy).toBe(false);
    expect(meatAfter.pendingShoppingItemId).toBeNull();
  });

  it('站长后台可以登录并跨家庭管理食材', async () => {
    await request(server).get('/api/admin/overview').expect(401);

    await adminAgent
      .post('/api/admin/login')
      .send({ username: 'e2e_admin', password: 'wrong-pass' })
      .expect(401);

    const login = await adminAgent
      .post('/api/admin/login')
      .send({ username: 'e2e_admin', password: 'e2e_admin_pass' })
      .expect(200);
    expect(login.body.username).toBe('e2e_admin');

    const me = await adminAgent.get('/api/admin/me').expect(200);
    expect(me.body.username).toBe('e2e_admin');

    const overview = await adminAgent.get('/api/admin/overview').expect(200);
    expect(overview.body.families).toBeGreaterThanOrEqual(1);
    expect(overview.body.ingredients).toBeGreaterThanOrEqual(1);

    const certs = await adminAgent.get('/api/admin/certs').expect(200);
    expect(certs.body).toEqual([]);

    const created = await adminAgent
      .post('/api/admin/ingredients')
      .send({
        familyId,
        name: '后台加的食材',
        category: 'OTHER',
        defaultUnit: '份',
      })
      .expect(201);
    expect(created.body.familyId).toBe(familyId);
    expect(created.body.familyName).toBe('E2E 测试家庭');

    const updated = await adminAgent
      .patch(`/api/admin/ingredients/${created.body.id}`)
      .send({ name: '后台改的食材', category: 'VEGETABLE' })
      .expect(200);
    expect(updated.body.name).toBe('后台改的食材');

    const found = await adminAgent
      .get('/api/admin/ingredients?search=后台改的')
      .expect(200);
    expect(found.body).toHaveLength(1);

    await adminAgent
      .delete(`/api/admin/ingredients/${created.body.id}`)
      .expect(204);

    const after = await adminAgent
      .get('/api/admin/ingredients?search=后台改的')
      .expect(200);
    expect(after.body).toHaveLength(0);

    await adminAgent
      .post('/api/admin/ingredients/recognize')
      .field('familyId', familyId)
      .attach('photo', Buffer.from('fake-image'), 'test.jpg')
      .expect(503);

    await adminAgent
      .post('/api/admin/dishes/recognize')
      .attach('photo', Buffer.from('fake-image'), 'test.jpg')
      .expect(503);

    const adminBatch = await adminAgent
      .post('/api/admin/ingredients/batch')
      .send({
        familyId,
        items: [
          { name: '后台独有酱', category: 'CONDIMENT' },
          { name: '五花肉' },
        ],
      })
      .expect(201);
    expect(adminBatch.body.created).toHaveLength(1);
    expect(adminBatch.body.created[0].name).toBe('后台独有酱');
    expect(adminBatch.body.skipped).toEqual(['五花肉']);

    const byCategory = await adminAgent
      .get(`/api/admin/ingredients?category=CONDIMENT&familyId=${familyId}`)
      .expect(200);
    expect(byCategory.body.length).toBeGreaterThanOrEqual(1);
    expect(
      byCategory.body.every(
        (row: { category: string; familyId: string }) =>
          row.category === 'CONDIMENT' && row.familyId === familyId,
      ),
    ).toBe(true);

    const unused = await adminAgent
      .get(
        `/api/admin/ingredients?usage=unused&familyId=${familyId}&search=后台独有酱`,
      )
      .expect(200);
    expect(unused.body).toHaveLength(1);

    const used = await adminAgent
      .get(
        `/api/admin/ingredients?usage=used&familyId=${familyId}&search=五花肉`,
      )
      .expect(200);
    expect(used.body).toHaveLength(1);
  });

  it('第二个账号可以用邀请码加入家庭', async () => {
    await agentB
      .post('/api/auth/register')
      .send({
        username: 'e2e_member',
        password: 'family123',
        nickname: '阿芳',
        avatarColor: '#6B8E6E',
      })
      .expect(201);

    const joined = await agentB
      .post('/api/families/join')
      .send({ inviteCode })
      .expect(200);

    expect(joined.body.id).toBe(familyId);
    expect(joined.body.members).toHaveLength(2);

    const me = await agentB.get('/api/auth/me').expect(200);
    expect(me.body.family.familyName).toBe('E2E 测试家庭');
    expect(me.body.family.role).toBe('MEMBER');
  });

  it('另一个家庭无法访问这个家庭的菜品', async () => {
    const registered = await agentC
      .post('/api/auth/register')
      .send({
        username: 'e2e_other',
        password: 'family123',
        nickname: '别家',
      })
      .expect(201);
    expect(registered.body.family).toBeNull();

    await agentC
      .post('/api/families')
      .send({ name: '另一个家庭' })
      .expect(201);

    await agentC.get(`/api/dishes/${dishId}`).expect(404);
    await agentC.get('/api/home').expect(200);
  });

  it('家庭成员可以点菜，做饭的人按菜标记做了', async () => {
    const order = await agentB
      .post('/api/orders')
      .send({
        note: '少放点糖',
        items: [{ dishId, note: '多一点汤汁' }],
      })
      .expect(201);

    expect(order.body.status).toBe('PENDING');
    expect(order.body.requester.nickname).toBe('阿芳');
    expect(order.body.items[0].dish.name).toBe('红烧肉');
    expect(order.body.items[0].status).toBe('PENDING');

    const upcoming = await agentA
      .get('/api/orders?scope=upcoming')
      .expect(200);
    expect(upcoming.body).toHaveLength(1);

    const itemId = order.body.items[0].id;
    const cooked = await agentA
      .patch(`/api/orders/items/${itemId}/status`)
      .send({ status: 'COOKED' })
      .expect(200);
    expect(cooked.body.items[0].status).toBe('COOKED');
    expect(cooked.body.status).toBe('COOKED');

    await agentA
      .patch(`/api/orders/items/${itemId}/status`)
      .send({ status: 'CANCELLED' })
      .expect(409);

    const detail = await agentA
      .get(`/api/dishes/${dishId}`)
      .expect(200);
    expect(detail.body.cookedCount).toBe(1);
    expect(detail.body.lastCookedOn).toBe(dateInAppTimeZone());
    expect(detail.body.cookedToday).toBe(true);

    const home = await agentA.get('/api/home').expect(200);
    expect(home.body.pendingOrders).toHaveLength(0);
    expect(home.body.mostCookedThisMonth).toHaveLength(1);
    expect(home.body.memberCount).toBe(2);
  });

  it('最近吃过的菜会被随机推荐过滤掉', async () => {
    const filtered = await agentA
      .get('/api/dishes/random?count=1&excludeRecentDays=3')
      .expect(200);
    expect(filtered.body).toHaveLength(0);

    const unfiltered = await agentA
      .get('/api/dishes/random?count=1&excludeRecentDays=0')
      .expect(200);
    expect(unfiltered.body).toHaveLength(1);
    expect(unfiltered.body[0].name).toBe('红烧肉');
  });

  it('想吃清单可以转成正式菜品', async () => {
    const wish = await agentB
      .post('/api/wishes')
      .send({ title: '可乐鸡翅', note: '甜甜的那种' })
      .expect(201);

    const converted = await agentB
      .post(`/api/wishes/${wish.body.id}/convert`)
      .expect(201);

    expect(converted.body.status).toBe('DONE');
    expect(converted.body.acceptedDish.name).toBe('可乐鸡翅');
    expect(converted.body.acceptedDish.category).toBe('OTHER');

    const dishes = await agentA.get('/api/dishes').expect(200);
    expect(dishes.body).toHaveLength(2);
  });

  it('家庭创建者可以移除成员，被移除后失去家庭访问权', async () => {
    const family = await agentA.get('/api/families/mine').expect(200);
    const member = family.body.members.find(
      (item: { role: string }) => item.role === 'MEMBER',
    );
    expect(member).toBeTruthy();

    await agentA
      .delete(`/api/families/members/${member.membershipId}`)
      .expect(204);

    await agentB.get('/api/home').expect(403);
    const updated = await agentA.get('/api/families/mine').expect(200);
    expect(updated.body.members).toHaveLength(1);
  });

  it('成员可以主动退出家庭，创建者可以解散家庭', async () => {
    await agentB.post('/api/families/join').send({ inviteCode }).expect(200);

    await agentA.post('/api/families/leave').expect(400);

    await agentB.post('/api/families/leave').expect(204);
    const meB = await agentB.get('/api/auth/me').expect(200);
    expect(meB.body.family).toBeNull();
    await agentB.get('/api/home').expect(403);

    await agentA.delete('/api/families/mine').expect(204);
    const meA = await agentA.get('/api/auth/me').expect(200);
    expect(meA.body.family).toBeNull();
    await agentA.get('/api/home').expect(403);

    await agentA
      .post('/api/families')
      .send({ name: '重建家庭' })
      .expect(201);
    const dishes = await agentA.get('/api/dishes').expect(200);
    expect(dishes.body).toHaveLength(0);
  });

  it('站长后台可以为家庭创建菜品', async () => {
    const mine = await agentA.get('/api/families/mine').expect(200);

    const created = await adminAgent
      .post('/api/admin/dishes')
      .field('familyId', mine.body.id)
      .field('name', '后台测试菜')
      .field('category', 'OTHER')
      .field('description', '后台创建的测试菜品')
      .field('tags', JSON.stringify(['测试']))
      .expect(201);
    expect(created.body.name).toBe('后台测试菜');

    const dishes = await agentA.get('/api/dishes').expect(200);
    expect(dishes.body).toHaveLength(1);
    expect(dishes.body[0].name).toBe('后台测试菜');
  });
});
