import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateTeamSectionsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one board section is required' })
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(50, { each: true })
  boardSections!: string[];
}
