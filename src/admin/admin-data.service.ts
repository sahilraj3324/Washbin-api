import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, isValidObjectId, Model } from 'mongoose';
import { Address } from '../addresses/schemas/address.schema';
import {
  BOOKING_STATUSES,
  BOOKING_TYPES,
  BookingStatus,
  BookingType,
} from '../bookings/booking-status';
import { Booking } from '../bookings/schemas/booking.schema';
import { Category } from '../categories/schemas/category.schema';
import { Customer } from '../customers/customer.schema';
import {
  Partner,
  PartnerStatus,
  VerificationStatus,
} from '../partners/partner.schema';
import { Service } from '../services/schemas/service.schema';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export interface AdminListOptions {
  page?: number;
  limit?: number;
  search?: string;
}

export interface AdminPartnerListOptions extends AdminListOptions {
  status?: PartnerStatus;
  verificationStatus?: VerificationStatus;
}

export interface AdminBookingListOptions extends AdminListOptions {
  status?: BookingStatus;
  bookingType?: BookingType;
}

@Injectable()
export class AdminDataService {
  constructor(
    @InjectModel(Customer.name)
    private readonly customerModel: Model<Customer>,
    @InjectModel(Partner.name)
    private readonly partnerModel: Model<Partner>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<Booking>,
    @InjectModel(Category.name)
    private readonly categoryModel: Model<Category>,
    @InjectModel(Service.name)
    private readonly serviceModel: Model<Service>,
    @InjectModel(Address.name)
    private readonly addressModel: Model<Address>,
  ) {}

  async dashboard() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      customers,
      partners,
      bookings,
      categories,
      services,
      bookingsToday,
      activeBookings,
      completedBookings,
      revenue,
      statusRows,
      recentBookings,
    ] = await Promise.all([
      this.customerModel.countDocuments().exec(),
      this.partnerModel.countDocuments().exec(),
      this.bookingModel.countDocuments().exec(),
      this.categoryModel.countDocuments().exec(),
      this.serviceModel.countDocuments().exec(),
      this.bookingModel.countDocuments({ createdAt: { $gte: today } }).exec(),
      this.bookingModel
        .countDocuments({
          status: {
            $in: [
              'pending',
              'searching_partner',
              'partner_assigned',
              'accepted',
              'on_the_way',
              'arrived',
              'in_progress',
            ],
          },
        })
        .exec(),
      this.bookingModel.countDocuments({ status: 'completed' }).exec(),
      this.bookingModel
        .aggregate<{ total: number }>([
          { $match: { status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$price.finalAmount' } } },
        ])
        .exec(),
      this.bookingModel
        .aggregate<{ _id: BookingStatus; count: number }>([
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ])
        .exec(),
      this.bookingModel
        .find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('customerId', 'name phone')
        .populate('serviceId', 'name')
        .populate('assignedPartnerId', 'businessName ownerName')
        .exec(),
    ]);

    const bookingsByStatus = Object.fromEntries(
      BOOKING_STATUSES.map((status) => [status, 0]),
    ) as Record<BookingStatus, number>;

    for (const row of statusRows) {
      if (BOOKING_STATUSES.includes(row._id)) {
        bookingsByStatus[row._id] = row.count;
      }
    }

    return {
      counts: {
        customers,
        partners,
        bookings,
        categories,
        services,
        bookingsToday,
        activeBookings,
        completedBookings,
      },
      totalRevenue: revenue[0]?.total ?? 0,
      currency: 'INR',
      bookingsByStatus,
      recentBookings,
    };
  }

  async customerAddresses(customerId: string): Promise<Address[]> {
    this.assertValidId(customerId, 'Customer');
    return this.addressModel
      .find({ customerId })
      .sort({ isDefault: -1, createdAt: -1 })
      .exec();
  }

  async partners(options: AdminPartnerListOptions) {
    const { page, limit, skip } = this.pagination(options);
    const filter: FilterQuery<Partner> = {};

    if (options.status) filter.status = options.status;
    if (options.verificationStatus) {
      filter.verificationStatus = options.verificationStatus;
    }
    if (options.search?.trim()) {
      const regex = new RegExp(this.escapeRegex(options.search.trim()), 'i');
      filter.$or = [
        { businessName: regex },
        { ownerName: regex },
        { phone: regex },
        { email: regex },
      ];
    }

    const [data, total] = await Promise.all([
      this.partnerModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.partnerModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async updatePartnerStatus(
    id: string,
    status: PartnerStatus,
  ): Promise<Partner> {
    this.assertValidId(id, 'Partner');
    const partner = await this.partnerModel
      .findByIdAndUpdate(id, { status }, { new: true, runValidators: true })
      .exec();

    if (!partner) throw new NotFoundException(`Partner ${id} not found`);
    return partner;
  }

  async reviewPartner(
    id: string,
    decision: 'verified' | 'rejected',
    rejectionReason?: string,
  ): Promise<Partner> {
    this.assertValidId(id, 'Partner');

    if (decision === 'rejected' && !rejectionReason?.trim()) {
      throw new BadRequestException(
        'A rejection reason is required when rejecting a partner',
      );
    }

    const update =
      decision === 'verified'
        ? {
            verificationStatus: VerificationStatus.Verified,
            $unset: { rejectionReason: 1 },
          }
        : {
            verificationStatus: VerificationStatus.Rejected,
            rejectionReason: rejectionReason?.trim(),
          };

    const partner = await this.partnerModel
      .findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .exec();

    if (!partner) throw new NotFoundException(`Partner ${id} not found`);
    return partner;
  }

  async bookings(options: AdminBookingListOptions) {
    const { page, limit, skip } = this.pagination(options);
    const filter: FilterQuery<Booking> = {};

    if (options.status) {
      if (!BOOKING_STATUSES.includes(options.status)) {
        throw new BadRequestException('Unknown booking status');
      }
      filter.status = options.status;
    }
    if (options.bookingType) {
      if (!BOOKING_TYPES.includes(options.bookingType)) {
        throw new BadRequestException('Unknown booking type');
      }
      filter.bookingType = options.bookingType;
    }

    const [data, total] = await Promise.all([
      this.bookingModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('customerId', 'name phone email')
        .populate('serviceId', 'name pricingType')
        .populate('assignedPartnerId', 'businessName ownerName phone')
        .exec(),
      this.bookingModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  private pagination(options: AdminListOptions) {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, options.limit ?? DEFAULT_PAGE_SIZE),
    );
    return { page, limit, skip: (page - 1) * limit };
  }

  private assertValidId(id: string, resource: string): void {
    if (!isValidObjectId(id)) {
      throw new NotFoundException(`${resource} ${id} not found`);
    }
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
