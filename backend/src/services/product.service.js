import mongoose from 'mongoose';
import HTTP_STATUS from '../constants/httpStatus.js';
import { Category, Product } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { slugify } from '../utils/slug.js';
import { deleteCloudinaryImage, uploadProductImages } from './cloudinary.service.js';

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
  rating: { avgRating: -1, reviewCount: -1, createdAt: -1 }
};

const resolveCategoryFilter = async (categoryParam) => {
  if (!categoryParam) return null;
  if (mongoose.Types.ObjectId.isValid(categoryParam)) {
    return categoryParam;
  }
  const category = await Category.findOne({ slug: categoryParam.toLowerCase() }).select('_id').lean();
  return category ? category._id : new mongoose.Types.ObjectId();
};

export const listProducts = async (query, { isAdmin = false } = {}) => {
  const { page, limit, skip } = parsePagination(query, { defaultLimit: 12, maxLimit: 100 });
  const filter = {};

  if (!isAdmin || query.includeDeleted !== 'true') {
    filter.isDeleted = false;
  }

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  if (query.category) {
    filter.category = await resolveCategoryFilter(query.category);
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }

  if (query.minRating !== undefined && query.minRating > 0) {
    filter.avgRating = { $gte: query.minRating };
  }

  if (query.inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (isAdmin && query.lowStock === 'true') {
    filter.stock = { $lt: 5 };
  }

  let sort = SORT_MAP[query.sort] || SORT_MAP.newest;
  if (query.search && (!query.sort || query.sort === 'newest')) {
    sort = { score: { $meta: 'textScore' }, createdAt: -1 };
  }

  const projection = query.search ? { score: { $meta: 'textScore' } } : {};

  const [items, total] = await Promise.all([
    Product.find(filter, projection)
      .populate('category', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter)
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total })
  };
};

export const getProductDetail = async (slugOrId) => {
  const query = mongoose.Types.ObjectId.isValid(slugOrId)
    ? { _id: slugOrId, isDeleted: false }
    : { slug: slugOrId.toLowerCase(), isDeleted: false };

  const product = await Product.findOne(query).populate('category', 'name slug').lean();
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
  }

  const relatedProducts = await Product.find({
    category: product.category._id,
    _id: { $ne: product._id },
    isDeleted: false
  })
    .populate('category', 'name slug')
    .sort({ avgRating: -1, createdAt: -1 })
    .limit(4)
    .lean();

  return { product, relatedProducts };
};

export const createProduct = async (payload, files = []) => {
  const category = await Category.findById(payload.category);
  if (!category) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Selected category does not exist');
  }

  const slug = slugify(payload.slug || payload.name);
  const existingSlug = await Product.findOne({ slug });
  if (existingSlug) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'A product with this slug already exists');
  }

  const existingSku = await Product.findOne({ sku: payload.sku.toUpperCase() });
  if (existingSku) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'A product with this SKU already exists');
  }

  const existingImages = payload.images || [];
  if (existingImages.length + files.length > 4) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'A product can have at most 4 images');
  }

  const uploadedImages = await uploadProductImages(files, payload.name);

  const product = await Product.create({
    name: payload.name,
    slug,
    description: payload.description,
    price: payload.price,
    category: category._id,
    sku: payload.sku.toUpperCase(),
    stock: payload.stock,
    images: [...existingImages, ...uploadedImages]
  });

  return Product.findById(product._id).populate('category', 'name slug').lean();
};

export const updateProduct = async (productId, payload, files = []) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
  }

  if (payload.category) {
    const category = await Category.findById(payload.category);
    if (!category) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Selected category does not exist');
    }
    product.category = category._id;
  }

  if (payload.name !== undefined) product.name = payload.name;
  if (payload.slug !== undefined) {
    const newSlug = slugify(payload.slug);
    const conflict = await Product.findOne({ slug: newSlug, _id: { $ne: product._id } });
    if (conflict) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'Another product already uses this slug');
    }
    product.slug = newSlug;
  }
  if (payload.description !== undefined) product.description = payload.description;
  if (payload.price !== undefined) product.price = payload.price;
  if (payload.sku !== undefined) {
    const normalizedSku = payload.sku.toUpperCase();
    const conflict = await Product.findOne({ sku: normalizedSku, _id: { $ne: product._id } });
    if (conflict) {
      throw new ApiError(HTTP_STATUS.CONFLICT, 'Another product already uses this SKU');
    }
    product.sku = normalizedSku;
  }
  if (payload.stock !== undefined) product.stock = payload.stock;

  // Manage images (max 4 total, clean up removed Cloudinary assets)
  let baseImages = product.images.map((img) => (img.toObject ? img.toObject() : img));
  const previousPublicIds = new Set(baseImages.map((img) => img.publicId).filter(Boolean));

  if (payload.images !== undefined) {
    baseImages = payload.images;
  } else if (payload.keepImageUrls !== undefined) {
    const keepSet = new Set(payload.keepImageUrls);
    baseImages = baseImages.filter((img) => keepSet.has(img.url));
  }

  if (baseImages.length + files.length > 4) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'A product can have at most 4 images');
  }

  if (files.length > 0) {
    const uploaded = await uploadProductImages(files, product.name);
    baseImages = [...baseImages, ...uploaded];
  }

  product.images = baseImages;
  await product.save();

  const nextPublicIds = new Set(baseImages.map((img) => img.publicId).filter(Boolean));
  for (const oldId of previousPublicIds) {
    if (!nextPublicIds.has(oldId)) {
      await deleteCloudinaryImage(oldId);
    }
  }

  return Product.findById(product._id).populate('category', 'name slug').lean();
};

export const softDeleteProduct = async (productId) => {
  const product = await Product.findByIdAndUpdate(
    productId,
    { $set: { isDeleted: true } },
    { new: true }
  );
  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
  }
  return product;
};

export const restockProduct = async (productId, stock) => {
  const product = await Product.findByIdAndUpdate(
    productId,
    { $set: { stock } },
    { new: true, runValidators: true }
  )
    .populate('category', 'name slug')
    .lean();

  if (!product) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Product not found');
  }
  return product;
};
