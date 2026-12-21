import HTTP_STATUS from '../constants/httpStatus.js';
import { Category, Product } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import { slugify } from '../utils/slug.js';

export const listCategories = async () => {
  return Category.find().sort({ name: 1 }).lean();
};

export const createCategory = async ({ name }) => {
  const slug = slugify(name);
  if (!slug) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid category name');
  }

  const existing = await Category.findOne({ slug });
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Category already exists');
  }

  return Category.create({ name, slug });
};

export const deleteCategory = async (categoryId) => {
  const productCount = await Product.countDocuments({ category: categoryId, isDeleted: false });
  if (productCount > 0) {
    throw new ApiError(
      HTTP_STATUS.CONFLICT,
      'Cannot delete category while active products are assigned to it'
    );
  }

  const deleted = await Category.findByIdAndDelete(categoryId);
  if (!deleted) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Category not found');
  }
};
