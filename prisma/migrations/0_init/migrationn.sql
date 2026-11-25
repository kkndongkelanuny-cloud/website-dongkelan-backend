CreateEnu
CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED');
CREATE TYPE "ReviewDecision" AS ENUM ('APPROVED', 'REJECTED');

--CreateTable roles--
CREATE TABLE "roles" (
    "id"SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "create_at" TIMESTAMP (6) NOT NULL DEFAULT CURRENT_TIMESTAMP
    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

--CreateTable users--
CREATE TABLE "users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "role_id" INTEGER NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true
    "create_at" TIMESTAMPZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uptade_at" TIMESTAMPZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

--CreateTbale sessions (connect-pg-simple compatible)--
CREATE TABLE "session" (
    "sid" VARCHAR NOT NULL,
    "sess"JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,
    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

--CreateTable media
CREATE TABLE "media"(
    "id" UUID NOT NULL DEFAULT gem_random_uuid(),
    "public_id" VARCHAR(255) NOT NULL,
    "url" TEXT NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "file_size" INTEGER NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "created_at" TIMESTAMPZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

--CreateTable profiles
CREATE TABLE "profiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "content" TEKST NOT NULL,
    "image_id" UUID,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_by"
)