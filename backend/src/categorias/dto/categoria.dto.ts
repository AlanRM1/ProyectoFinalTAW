import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { limpiar } from '../../common/transforms.js';

export class CreateCategoriaDto {
  @Transform(limpiar) @IsString() @MinLength(2, { message: 'El nombre es muy corto' }) @MaxLength(80)
  nombre: string;
}

export class UpdateCategoriaDto extends PartialType(CreateCategoriaDto) {}
