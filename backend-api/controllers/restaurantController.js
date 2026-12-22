// =====================================================
// FoodiGo — controllers/restaurantController.js
// =====================================================

const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const slugify = require('../utils/slugify');
const { deleteFile } = require('../utils/fileHelper');
const { ROLES, RESTAURANT_STATUS, USER_STATUS } = require('../utils/constants');

const parseRestaurantAddress = (body, { required = false } = {}) => {
  let address = body.address;
  if (typeof address === 'string') {
    try {
      address = JSON.parse(address);
    } catch {
      throw new ApiError(400, 'Adresse invalide', 'INVALID_ADDRESS');
    }
  }
  if (!address || typeof address !== 'object' || Array.isArray(address)) {
    address = {
      street: body['address[street]'],
      city: body['address[city]'],
      zip: body['address[zip]'],
    };
  }

  const street = typeof address.street === 'string' ? address.street.trim() : '';
  const city = typeof address.city === 'string' ? address.city.trim() : '';
  const zip = typeof address.zip === 'string' ? address.zip.trim() : '';

  if (required && (!street || !city)) {
    throw new ApiError(400, 'La rue et la ville du restaurant sont requises', 'MISSING_ADDRESS');
  }
  if (!required && !street && !city && !zip) return null;

  return { ...address, street, city, zip };
};

// =====================================================
// OWNER
// =====================================================

// POST /api/v1/owner/restaurants
const createRestaurant = asyncHandler(async (req, res) => {
  const { name, description, phone, address, deliveryFee, openingHours } = req.body;

  const baseSlug = slugify(name);
  let slug = baseSlug;
  let i = 1;
  while (await Restaurant.findOne({ slug })) {
    slug = `${baseSlug}-${i++}`;
  }

  const logo = req.file ? `/uploads/${req.file.filename}` : null;

  const restaurant = await Restaurant.create({
    owner: req.user._id,
    name,
    slug,
    description,
    phone,
    address,
    deliveryFee,
    openingHours,
    logo,
    status: RESTAURANT_STATUS.PENDING,
    isOpen: false,
  });

  res.status(201).json({
    success: true,
    message: 'Restaurant créé — en attente de validation',
    data: { restaurant },
  });
});

// GET /api/v1/owner/restaurants
const getMyRestaurants = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    data: { restaurants, count: restaurants.length },
  });
});

// GET /api/v1/owner/restaurants/:id
const getMyRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.id, owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }
  res.status(200).json({ success: true, data: { restaurant } });
});

// PUT /api/v1/owner/restaurants/:id
const updateMyRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.id, owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }

  const allowed = ['name', 'description', 'phone', 'address', 'deliveryFee', 'openingHours'];
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) restaurant[k] = req.body[k];
  });

  if (req.file) {
    restaurant.logo = `/uploads/${req.file.filename}`;
  }

  await restaurant.save();

  res.status(200).json({
    success: true,
    message: 'Restaurant mis à jour',
    data: { restaurant },
  });
});

// PATCH /api/v1/owner/restaurants/:id/toggle-open
const toggleOpen = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.id, owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }

  if (restaurant.status !== RESTAURANT_STATUS.ACTIVE) {
    throw new ApiError(403, 'Restaurant non actif — impossible d\'ouvrir/fermer', 'NOT_ACTIVE');
  }

  restaurant.isOpen = !restaurant.isOpen;
  await restaurant.save();

  res.status(200).json({
    success: true,
    message: `Restaurant ${restaurant.isOpen ? 'ouvert' : 'fermé'}`,
    data: { restaurant },
  });
});

// =====================================================
// ADMIN
// =====================================================

// GET /api/v1/admin/restaurants
const getAllRestaurants = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const skip = (Number(page) - 1) * Number(limit);

  const [restaurants, total, statusCounts] = await Promise.all([
    Restaurant.find(filter)
      .populate('owner', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Restaurant.countDocuments(filter),
    Restaurant.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);
  const summary = statusCounts.reduce((counts, item) => {
    counts[item._id] = item.count;
    return counts;
  }, { pending: 0, active: 0, inactive: 0, blocked: 0 });

  res.status(200).json({
    success: true,
    data: {
      restaurants,
      summary: { total: Object.values(summary).reduce((sum, count) => sum + count, 0), ...summary },
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)),
      },
    },
  });
});

// GET /api/v1/admin/restaurant-owners
const getRestaurantOwners = asyncHandler(async (req, res) => {
  const owners = await User.find({ role: ROLES.RESTAURANT_OWNER })
    .select('_id firstName lastName email')
    .sort({ lastName: 1, firstName: 1 });

  res.status(200).json({
    success: true,
    data: { owners },
  });
});

// GET /api/v1/admin/restaurants/pending
const getPendingRestaurants = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ status: RESTAURANT_STATUS.PENDING })
    .populate('owner', 'firstName lastName email phone')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { restaurants, count: restaurants.length },
  });
});

// GET /api/v1/admin/restaurants/:id
const getRestaurantByIdAdmin = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id)
    .populate('owner', 'firstName lastName email phone');
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }
  res.status(200).json({ success: true, data: { restaurant } });
});

// PATCH /api/v1/admin/restaurants/:id/approve
const approveRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }
  if (restaurant.status === RESTAURANT_STATUS.ACTIVE) {
    throw new ApiError(400, 'Restaurant déjà actif', 'ALREADY_ACTIVE');
  }

  restaurant.status = RESTAURANT_STATUS.ACTIVE;
  restaurant.isOpen = true;
  await restaurant.save();

  res.status(200).json({
    success: true,
    message: 'Restaurant approuvé',
    data: { restaurant },
  });
});

// PATCH /api/v1/admin/restaurants/:id/reject
const rejectRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }

  restaurant.status = RESTAURANT_STATUS.INACTIVE;
  restaurant.isOpen = false;
  await restaurant.save();

  res.status(200).json({
    success: true,
    message: 'Restaurant refusé',
    data: { restaurant },
  });
});

// PATCH /api/v1/admin/restaurants/:id/block
const blockRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }

  restaurant.status = RESTAURANT_STATUS.BLOCKED;
  restaurant.isOpen = false;
  await restaurant.save();

  res.status(200).json({
    success: true,
    message: 'Restaurant bloqué',
    data: { restaurant },
  });
});

// PATCH /api/v1/admin/restaurants/:id/unblock
const unblockRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');
  }

  restaurant.status = RESTAURANT_STATUS.ACTIVE;
  restaurant.isOpen = true;
  await restaurant.save();

  res.status(200).json({
    success: true,
    message: 'Restaurant débloqué',
    data: { restaurant },
  });
});


// PUT /api/v1/owner/restaurants/:id/hours
const updateHours = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.id, owner: req.user._id });
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');

  restaurant.openingHours = req.body.openingHours;
  await restaurant.save();

  res.status(200).json({ success: true, message: 'Horaires mis a jour', data: { restaurant } });
});


// POST /api/v1/admin/restaurants
// Créer un restaurant en tant qu'Admin (choisir l'owner)
const createRestaurantAdmin = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    phone,
    address,
    deliveryFee,
    ownerId,
    ownerFirstName,
    ownerLastName,
    ownerEmail,
    ownerPassword,
  } = req.body;
  const restaurantAddress = parseRestaurantAddress(req.body, { required: true });

  let owner;
  if (ownerId) {
    owner = await User.findOne({ _id: ownerId, role: ROLES.RESTAURANT_OWNER });
    if (!owner) throw new ApiError(404, 'Propriétaire introuvable', 'OWNER_NOT_FOUND');
  } else {
    if (!ownerFirstName || !ownerLastName || !ownerEmail || !ownerPassword) {
      throw new ApiError(400, 'Informations du compte restaurateur requises', 'MISSING_OWNER_ACCOUNT');
    }
    if (ownerPassword.length < 6) {
      throw new ApiError(400, 'Mot de passe : min 6 caractères', 'INVALID_PASSWORD');
    }
    const normalizedEmail = ownerEmail.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
      throw new ApiError(409, 'Email deja utilise', 'EMAIL_TAKEN');
    }
    owner = await User.create({
      firstName: ownerFirstName.trim(),
      lastName: ownerLastName.trim(),
      email: normalizedEmail,
      password: ownerPassword,
      phone: phone || '',
      role: ROLES.RESTAURANT_OWNER,
      status: USER_STATUS.ACTIVE,
    });
  }

  const baseSlug = slugify(name);
  let slug = baseSlug;
  let i = 1;
  while (await Restaurant.findOne({ slug })) { slug = `${baseSlug}-${i++}`; }

  const logo = req.file ? `/uploads/${req.file.filename}` : null;
  let restaurant;
  try {
    restaurant = await Restaurant.create({
      owner: owner._id,
      name,
      slug,
      description,
      phone,
      address: restaurantAddress,
      deliveryFee,
      logo,
      status: RESTAURANT_STATUS.ACTIVE,
      isOpen: true,
    });
  } catch (error) {
    if (!ownerId) await User.findByIdAndDelete(owner._id);
    throw error;
  }

  res.status(201).json({ success: true, message: 'Restaurant créé', data: { restaurant } });
});

// PUT /api/v1/admin/restaurants/:id
// Modifier un restaurant (Admin)
const updateRestaurantAdmin = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');

  const allowed = ['name', 'description', 'phone', 'address', 'deliveryFee', 'isOpen', 'status'];
  allowed.forEach(k => {
    if (k !== 'address' && req.body[k] !== undefined) restaurant[k] = req.body[k];
  });
  const restaurantAddress = parseRestaurantAddress(req.body);
  if (restaurantAddress) restaurant.address = restaurantAddress;

  if (req.file) {
    deleteFile(restaurant.logo);
    restaurant.logo = `/uploads/${req.file.filename}`;
  }

  await restaurant.save();

  const owner = await User.findById(restaurant.owner);
  if (owner) {
    if (req.body.ownerFirstName !== undefined) owner.firstName = req.body.ownerFirstName;
    if (req.body.ownerLastName !== undefined) owner.lastName = req.body.ownerLastName;
    if (req.body.ownerEmail !== undefined) {
      const normalizedEmail = req.body.ownerEmail.trim().toLowerCase();
      if (normalizedEmail && normalizedEmail !== owner.email) {
        const exists = await User.findOne({ email: normalizedEmail, _id: { $ne: owner._id } });
        if (exists) throw new ApiError(409, 'Email deja utilise', 'EMAIL_TAKEN');
      }
      owner.email = normalizedEmail;
    }
    if (req.body.ownerPassword !== undefined && req.body.ownerPassword !== '') {
      if (req.body.ownerPassword.length < 6) {
        throw new ApiError(400, 'Mot de passe : min 6 caractères', 'INVALID_PASSWORD');
      }
      owner.password = req.body.ownerPassword;
    }
    await owner.save();
  }
  res.status(200).json({ success: true, message: 'Restaurant mis à jour', data: { restaurant } });
});

// DELETE /api/v1/admin/restaurants/:id
// Supprimer un restaurant (Admin)
const deleteRestaurantAdmin = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant introuvable', 'NOT_FOUND');

  // Supprimer aussi les produits / catégories liés
  const Product = require('../models/Product');
  const Category = require('../models/Category');
  await Product.deleteMany({ restaurant: restaurant._id });
  await Category.deleteMany({ restaurant: restaurant._id });

  // Supprimer le logo
  deleteFile(restaurant.logo);
  await restaurant.deleteOne();

  res.status(200).json({ success: true, message: 'Restaurant supprimé' });
});

module.exports = {
  // Owner
  createRestaurant,
  getMyRestaurants,
  getMyRestaurantById,
  updateMyRestaurant,
  toggleOpen,
  updateHours,
  // Admin
  getAllRestaurants,
  getRestaurantOwners,
  getPendingRestaurants,
  getRestaurantByIdAdmin,
  approveRestaurant,
  rejectRestaurant,
  blockRestaurant,
  unblockRestaurant,
  createRestaurantAdmin,
  updateRestaurantAdmin,
  deleteRestaurantAdmin,
};




