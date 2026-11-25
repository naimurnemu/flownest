import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { NotificationsGateway } from "./notifications.gateway.js";

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService, 
    private readonly gateway: NotificationsGateway
  ) {}
}