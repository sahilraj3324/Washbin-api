import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { Address, AddressSchema } from '../addresses/schemas/address.schema';
import { AddressesModule } from '../addresses/addresses.module';
import { OperationalAreasController } from '../addresses/operational-areas.controller';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import { CategoriesModule } from '../categories/categories.module';
import {
  Category,
  CategorySchema,
} from '../categories/schemas/category.schema';
import { Customer, CustomerSchema } from '../customers/customer.schema';
import { CustomersModule } from '../customers/customers.module';
import { Partner, PartnerSchema } from '../partners/partner.schema';
import { PartnersModule } from '../partners/partners.module';
import { Service, ServiceSchema } from '../services/schemas/service.schema';
import { ServicesModule } from '../services/services.module';
import { AdminAuthGuard } from '../admin-auth/admin-auth.guard';
import { FirebaseModule } from '../firebase/firebase.module';
import { Admin, AdminSchema } from './admin.schema';
import { AdminCategoriesController } from './admin-categories.controller';
import { AdminBookingsController } from './admin-bookings.controller';
import { AdminCustomersController } from './admin-customers.controller';
import { AdminDashboardController } from './admin-dashboard.controller';
import { AdminDataService } from './admin-data.service';
import { AdminPartnersController } from './admin-partners.controller';
import { AdminServicesController } from './admin-services.controller';
import { AdminService } from './admin.service';
import { AdminUploadsController } from './admin-uploads.controller';
import { AdminUploadsService } from './admin-uploads.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Admin.name, schema: AdminSchema },
      { name: Address.name, schema: AddressSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Partner.name, schema: PartnerSchema },
      { name: Service.name, schema: ServiceSchema },
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) throw new Error('JWT_SECRET is not defined');
        return { secret };
      },
    }),
    CustomersModule,
    AddressesModule,
    PartnersModule,
    CategoriesModule,
    ServicesModule,
    FirebaseModule,
  ],
  controllers: [
    AdminCustomersController,
    AdminCategoriesController,
    AdminServicesController,
    AdminDashboardController,
    AdminPartnersController,
    AdminBookingsController,
    OperationalAreasController,
    AdminUploadsController,
  ],
  providers: [
    AdminService,
    AdminAuthGuard,
    AdminDataService,
    AdminUploadsService,
  ],
  exports: [AdminService],
})
export class AdminModule {}
