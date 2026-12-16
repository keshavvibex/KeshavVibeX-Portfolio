
import { seedSections } from "./seed.js";

try {
    await seedSections();
    process.exit(0);
} catch (error) {
    console.error("\nDatabase seeding failed:", error.message);
    process.exit(1);
}
