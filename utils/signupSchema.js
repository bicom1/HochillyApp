import * as Yup from "yup";
import { isValidPhoneNumber, phoneValidationMessage } from "./phoneUtils";

const validationSchema = Yup.object().shape({
  name: Yup.string()
    .required("Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be less than 50 characters")
    .matches(/^[a-zA-Z\s]+$/, "Name can only contain letters and spaces"),

  phoneNumber: Yup.string()
    .required("Phone number is required")
    .test("phone-valid", phoneValidationMessage, (value) =>
      isValidPhoneNumber(value)
    ),

  email: Yup.string().required("Email is required").email("Invalid email format"),

  password: Yup.string()
    .required("Password is required")
    .min(6, "Password must be at least 6 characters long"),
});

export default validationSchema;
