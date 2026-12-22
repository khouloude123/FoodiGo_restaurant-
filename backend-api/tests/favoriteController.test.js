const test = require('node:test');
const assert = require('node:assert/strict');
const Favorite = require('../models/Favorite');
const Restaurant = require('../models/Restaurant');
const {
  getMyFavorites,
  addFavorite,
  removeFavorite,
} = require('../controllers/favoriteController');

const invoke = (handler, req) =>
  new Promise((resolve, reject) => {
    const res = {
      statusCode: null,
      body: null,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        resolve(this);
        return this;
      },
    };
    handler(req, res, reject);
  });

test('client favorite listing excludes deleted restaurant references', async () => {
  const originalFind = Favorite.find;
  Favorite.find = (filter) => {
    assert.equal(filter.client, 'client-id');
    return {
      sort() {
        return this;
      },
      populate: async () => [
        { restaurant: { _id: 'restaurant-id' } },
        { restaurant: null },
      ],
    };
  };

  try {
    const response = await invoke(getMyFavorites, {
      user: { _id: 'client-id' },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.favorites.length, 1);
  } finally {
    Favorite.find = originalFind;
  }
});

test('adding a favorite is restricted to an active restaurant and client', async () => {
  const originalRestaurantFindOne = Restaurant.findOne;
  const originalFavoriteFindOneAndUpdate = Favorite.findOneAndUpdate;
  const restaurantId = '507f1f77bcf86cd799439011';
  Restaurant.findOne = (filter) => {
    assert.equal(filter._id, restaurantId);
    assert.equal(filter.status, 'active');
    return { select: async () => ({ _id: restaurantId }) };
  };
  Favorite.findOneAndUpdate = (filter, update, options) => {
    assert.deepEqual(filter, {
      client: 'client-id',
      restaurant: restaurantId,
    });
    assert.deepEqual(update.$setOnInsert, {
      client: 'client-id',
      restaurant: restaurantId,
    });
    assert.equal(options.upsert, true);
    return {
      populate: async () => ({
        restaurant: { _id: restaurantId },
      }),
    };
  };

  try {
    const response = await invoke(addFavorite, {
      user: { _id: 'client-id' },
      params: { restaurantId },
    });

    assert.equal(response.statusCode, 201);
    assert.equal(response.body.data.favorite.restaurant._id, restaurantId);
  } finally {
    Restaurant.findOne = originalRestaurantFindOne;
    Favorite.findOneAndUpdate = originalFavoriteFindOneAndUpdate;
  }
});

test('removing a favorite only affects the requesting client', async () => {
  const originalDeleteOne = Favorite.deleteOne;
  const restaurantId = '507f1f77bcf86cd799439011';
  Favorite.deleteOne = async (filter) => {
    assert.deepEqual(filter, {
      client: 'client-id',
      restaurant: restaurantId,
    });
    return { deletedCount: 1 };
  };

  try {
    const response = await invoke(removeFavorite, {
      user: { _id: 'client-id' },
      params: { restaurantId },
    });

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.removed, true);
  } finally {
    Favorite.deleteOne = originalDeleteOne;
  }
});
