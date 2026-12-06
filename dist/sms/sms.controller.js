"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmsController = void 0;
const common_1 = require("@nestjs/common");
const auth_guard_1 = require("../auth/auth.guard");
const premium_guard_1 = require("../auth/premium.guard");
const create_sms_url_dto_1 = require("./dto/create-sms-url.dto");
const update_sms_url_dto_1 = require("./dto/update-sms-url.dto");
const sms_service_1 = require("./sms.service");
let SmsController = class SmsController {
    sms;
    constructor(sms) {
        this.sms = sms;
    }
    create(req, dto) {
        return this.sms.create(req.user.id, dto);
    }
    list(req) {
        return this.sms.list(req.user.id);
    }
    update(req, id, dto) {
        return this.sms.update(req.user.id, id, dto);
    }
    remove(req, id) {
        return this.sms.remove(req.user.id, id);
    }
};
exports.SmsController = SmsController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, create_sms_url_dto_1.CreateSmsUrlDto]),
    __metadata("design:returntype", void 0)
], SmsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SmsController.prototype, "list", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, update_sms_url_dto_1.UpdateSmsUrlDto]),
    __metadata("design:returntype", void 0)
], SmsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SmsController.prototype, "remove", null);
exports.SmsController = SmsController = __decorate([
    (0, common_1.Controller)('api/sms/urls'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard, premium_guard_1.PremiumGuard),
    __metadata("design:paramtypes", [sms_service_1.SmsService])
], SmsController);
//# sourceMappingURL=sms.controller.js.map