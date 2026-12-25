
import Contact from "../models/Contact.js";
import { sendEnquiryEmails } from "../utils/mailer.js";
import { contactValidator } from "../validators/contact.validator.js";

export const createContact = async (req, res) => {
    try {
        console.log("Incoming contact data:", req.body);

        const validation = contactValidator.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Please check your form details.",
                errors: validation.error.flatten().fieldErrors,
            });
        }

        console.log("Validation successful");

        const contact = await Contact.create(validation.data);
        sendEnquiryEmails(contact); 
        console.log("Contact saved:", contact._id);


        return res.status(201).json({
            success: true,
            message: "Your enquiry has been submitted successfully.",
            data: {
                id: contact._id,
            },
        });

    } catch (error) {
        console.error("Create contact error:", error);
        console.error("CONTACT API ERROR:", error);
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to submit your enquiry.",
             debug: error.message,
        });
    }
};
