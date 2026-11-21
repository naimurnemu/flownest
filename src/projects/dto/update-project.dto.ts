import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsIn(['active', 'completed', 'pending'])
  status?: string;
}