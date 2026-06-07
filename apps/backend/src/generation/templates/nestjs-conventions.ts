/**
 * NestJS conventions and patterns injected into every generation prompt.
 * This ensures the AI always produces idiomatic, wirable NestJS code.
 */
export const NESTJS_CONVENTIONS = `
## NestJS Coding Conventions (MUST FOLLOW)

### Module Structure
- Every feature has its own module: <name>.module.ts
- Module imports: TypeOrmModule.forFeature([Entity]) if using database
- Module exports: only what other modules need (typically the service)
- Always use @Module({ imports, controllers, providers, exports })

### Controller Rules
- Decorate with @Controller('<resource>') — kebab-case, plural
- Use @ApiTags('<resource>') for Swagger grouping
- Use @ApiOperation({ summary: '...' }) on every route
- Use @ApiResponse({ status: X, description: '...' }) for each status code
- Use @UseGuards(JwtGuard) or @UseGuards(ApiKeyGuard) on protected routes
- Use @Body() for POST/PUT, @Param('id') for resource IDs, @Query() for pagination

### Service Rules
- Services contain ALL business logic — controllers are thin
- Constructor-inject repositories and other services via DI
- Use async/await consistently — never mix callbacks
- Throw appropriate HTTP exceptions: NotFoundException, BadRequestException, ConflictException
- Return typed responses — never return 'any'

### DTO Rules
- Use class-validator decorators on all DTO properties
- CreateDto: all required fields + validation
- UpdateDto: extends PartialType(CreateDto) — never duplicate field definitions
- Use @ApiProperty() on every field for Swagger docs
- Common validators: @IsString(), @IsEmail(), @IsNumber(), @IsOptional(), @IsEnum()

### Repository Pattern
- Abstract data access behind a repository class
- Repository injects TypeORM Repository<Entity> via @InjectRepository
- Methods: findAll(), findById(), create(), update(), delete()
- Never write raw SQL in services — go through repository

### Guard Rules
- JwtGuard: extends AuthGuard('jwt') from @nestjs/passport
- RolesGuard: checks @Roles() decorator on route handler
- Always apply guards at controller or route level, never inside service

### Testing Rules
- Service spec file: <name>.service.spec.ts
- Use Jest + @nestjs/testing TestingModule
- Mock all dependencies: { provide: Repository, useValue: mockRepo }
- Test happy path + error cases
- Use beforeEach to reset mocks

### File Naming (STRICT)
- Modules: <name>.module.ts
- Controllers: <name>.controller.ts
- Services: <name>.service.ts
- Repositories: <name>.repository.ts
- Entities: <name>.entity.ts
- DTOs: create-<name>.dto.ts, update-<name>.dto.ts
- Guards: <name>.guard.ts
- Decorators: <name>.decorator.ts
- Specs: <name>.service.spec.ts
- Barrel: index.ts
`;
