import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module.js";
import { UsersService } from "./application/users.service.js";
import { UsersController } from "./presentation/users.controller.js";

@Module({
	imports: [DatabaseModule],
	controllers: [UsersController],
	providers: [UsersService],
})
export class UsersModule {}
