import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { RequestMethod, ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // short links live at the root (/abc123), everything else under /api
  app.setGlobalPrefix('api', {
    exclude: [{ path: ':code', method: RequestMethod.GET }],
  });

  app.useGlobalPipes(new ValidationPipe(
    {
      whitelist: true,forbidNonWhitelisted:true,transform:true
    }
  ));
  await app.listen(process.env.PORT ?? 3000,'0.0.0.0');
}
bootstrap();
