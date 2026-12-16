
import { supabase } from "./index.js";
import { SEED, SEED_VISIBLE } from "./seed-data.js";

export async function seedSections() {
    console.log("\nStarting portfolio database seeding...\n");

    const sections = Object.entries(SEED);

    let inserted = 0;
    let skipped = 0;

    for (const [key, data] of sections) {
        const { error } = await supabase
            .from("sections")
            .upsert(
                {
                    key,
                    visible: SEED_VISIBLE[key] ?? true,
                    data,
                    updated_at: Math.floor(Date.now() / 1000)
                },
                {
                    onConflict: "key",
                    ignoreDuplicates: true
                }
            );

        if (error) {
            console.log(error)
            throw new Error(
                `Failed to seed "${key}": ${error.message}`
            );
        }

        // Check whether the section was inserted or already existed.
        const { data: record, error: checkError } = await supabase
            .from("sections")
            .select("key")
            .eq("key", key)
            .single();

        if (checkError || !record) {
            throw new Error(`Could not verify section "${key}"`);
        }

        console.log(`Processed: ${key}`);
        inserted++;
    }

    console.log("\nPortfolio seeding completed!");
    console.log(`Total sections processed: ${inserted}`);
}
